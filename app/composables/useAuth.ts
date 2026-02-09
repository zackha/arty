// app/composables/useAuth.ts
const origin = () => (process.client ? window.location.origin : useRequestURL().origin);

const redirectAfterAuth = async (u?: any) => {
  const su = useSupabaseUser(); // fallback (reactive user güncellenmiş olabilir)
  const meta = u?.user_metadata ?? su.value?.user_metadata;
  const done = !!meta?.onboarding_done;
  await navigateTo(done ? "/" : "/onboarding");
};

type Result = { ok: true; message?: string } | { ok: false; message: string };

export const useAuth = () => {
  const supabase = useSupabaseClient();
  const workspace = useWorkspace();

  const signInWithPassword = async (email: string, password: string): Promise<Result> => {
    const { data: signIn, error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
    if (!signInErr) {
      await redirectAfterAuth(signIn.user);
      return { ok: true };
    }

    const { data: signUp, error: signUpErr } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${origin()}/confirm` },
    });

    if (signUpErr) return { ok: false, message: signUpErr.message };

    const identities = signUp.user?.identities ?? [];
    if (!identities.length) return { ok: false, message: "Bu email zaten kayıtlı. Şifreni kontrol et." };

    if (!signUp.session) return { ok: true, message: "Kayıt oluşturuldu. Email doğrulama linkini kontrol et." };

    await redirectAfterAuth(signUp.user);
    return { ok: true };
  };

  const sendMagicLink = async (email: string): Promise<Result> => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${origin()}/confirm`,
      },
    });

    if (error) return { ok: false, message: error.message };
    return { ok: true, message: "Magic link gönderildi. Email kutunu kontrol et." };
  };

  const sendResetLink = async (email: string): Promise<Result> => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin()}/confirm?mode=recovery`,
    });

    if (error) return { ok: false, message: error.message };
    return { ok: true, message: "Şifre sıfırlama linki gönderildi. Email kutunu kontrol et." };
  };

  const updatePassword = async (password: string): Promise<Result> => {
    const { data, error } = await supabase.auth.updateUser({ password });
    if (error) return { ok: false, message: error.message };

    await redirectAfterAuth(data.user);
    return { ok: true, message: "Şifren güncellendi." };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    workspace.reset();
  };

  return { signInWithPassword, sendMagicLink, sendResetLink, updatePassword, signOut };
};
