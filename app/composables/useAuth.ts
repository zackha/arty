// app/composables/useAuth.ts
const origin = () => (process.client ? window.location.origin : useRequestURL().origin);

type Result = { ok: true; message?: string } | { ok: false; message: string };

const redirectAfterAuth = async (u?: any) => {
  const su = useSupabaseUser(); // reactive fallback
  const meta = u?.user_metadata ?? su.value?.user_metadata;
  await navigateTo(meta?.onboarding_done ? "/" : "/onboarding");
};

export const useAuth = () => {
  const supabase = useSupabaseClient();
  const workspace = useWorkspace();

  const signInWithPassword = async (email: string, password: string): Promise<Result> => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) {
      await redirectAfterAuth(data.user);
      return { ok: true };
    }

    const { data: signUp, error: signUpErr } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${origin()}/confirm` },
    });
    if (signUpErr) return { ok: false, message: signUpErr.message };

    if (!(signUp.user?.identities ?? []).length) return { ok: false, message: "Bu email zaten kayıtlı. Şifreni kontrol et." };
    if (!signUp.session) return { ok: true, message: "Kayıt oluşturuldu. Email doğrulama linkini kontrol et." };

    await redirectAfterAuth(signUp.user);
    return { ok: true };
  };

  const sendMagicLink = async (email: string): Promise<Result> => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, emailRedirectTo: `${origin()}/confirm` },
    });
    return error ? { ok: false, message: error.message } : { ok: true, message: "Magic link gönderildi. Email kutunu kontrol et." };
  };

  const sendResetLink = async (email: string): Promise<Result> => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin()}/confirm?mode=recovery` });
    return error ? { ok: false, message: error.message } : { ok: true, message: "Şifre sıfırlama linki gönderildi. Email kutunu kontrol et." };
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
