const getOrigin = () => (import.meta.client ? window.location.origin : useRequestURL().origin);

const buildRedirectUrl = (mode?: string) => {
  // Electron registers the `arty://` scheme and forwards it back to the
  // local Nuxt `/confirm` route. Browser sessions continue to use their
  // current web origin.
  const isElectron =
    import.meta.client &&
    (Boolean(window.electron) ||
      (window.location.hostname === "127.0.0.1" && window.location.port !== "3000") ||
      (window.location.hostname === "localhost" && window.location.port !== "3000"));
  const url = isElectron ? new URL("arty://confirm") : new URL("/confirm", getOrigin());
  if (mode) url.searchParams.set("mode", mode);
  return url.toString();
};

const ok = (message?: string): AuthResult => ({ ok: true, message });
const fail = (message: string): AuthResult => ({ ok: false, message });

export const useAuth = () => {
  const supabase = useSupabaseClient();

  const signInWithPassword = async (email: string, password: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (!error) {
      await navigateTo("/");
      return ok();
    }

    const { data: signUp, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: buildRedirectUrl() },
    });

    if (signUpError) return fail(signUpError.message);
    if (!(signUp.user?.identities ?? []).length) return fail("Şifre hatalı. Lütfen tekrar deneyin.");
    if (!signUp.session) return ok("Kayıt oluşturuldu. Email doğrulama linkini kontrol et.");

    await navigateTo("/");
    return ok();
  };

  const sendMagicLink = async (email: string): Promise<AuthResult> => {
    const redirectTo = buildRedirectUrl();

    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: redirectTo } });
    if (!error) return ok("Giriş linki gönderildi. Email kutunu kontrol et.");

    const { error: signUpError } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: redirectTo } });
    return signUpError ? fail(signUpError.message) : ok("Kayıt maili gönderildi. Email kutunu kontrol et.");
  };

  const sendResetLink = async (email: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: buildRedirectUrl("recovery") });
    return error ? fail(error.message) : ok("Şifre sıfırlama linki gönderildi. Email kutunu kontrol et.");
  };

  const updatePassword = async (password: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return fail(error.message);
    await navigateTo("/");
    return ok("Şifren güncellendi.");
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    clearNuxtData();
    clearNuxtState();
    await navigateTo("/");
  };

  return { signInWithPassword, sendMagicLink, sendResetLink, updatePassword, signOut };
};
