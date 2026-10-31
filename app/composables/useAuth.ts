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
const sent = (kind: AuthSentKind): AuthResult => ({ ok: true, sent: kind });
const fail = (message: string): AuthResult => ({ ok: false, message });

// Supabase words its errors in English; the ones people actually run into are said here.
const AUTH_ERRORS: Record<string, string> = {
  over_email_send_rate_limit: "Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.",
  over_request_rate_limit: "Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.",
  email_address_invalid: "Geçerli bir email adresi yaz.",
  weak_password: "Bu şifre çok zayıf. Daha güçlü bir şifre seç.",
  same_password: "Yeni şifre eskisiyle aynı olamaz.",
};
const failWith = (error: { code?: string; message: string }) => fail(AUTH_ERRORS[error.code ?? ""] ?? error.message);

export const useAuth = () => {
  const supabase = useSupabaseClient();
  const { me } = useWorkspace();
  const { isElectron } = useDesktopPlatform();

  const signInWithPassword = async (email: string, password: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (!error) {
      await navigateTo("/");
      return ok();
    }

    if (error.code === "user_banned") return fail("Bu hesap organizasyondan çıkarıldı.");

    const { data: signUp, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: buildRedirectUrl() },
    });

    if (signUpError) return failWith(signUpError);
    if (!(signUp.user?.identities ?? []).length) return fail("Şifre hatalı. Lütfen tekrar deneyin.");
    if (!signUp.session) return sent("signup");

    await navigateTo("/");
    return ok();
  };

  const sendMagicLink = async (email: string): Promise<AuthResult> => {
    const redirectTo = buildRedirectUrl();

    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: redirectTo } });
    if (!error) return sent("login");

    const { error: signUpError } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: redirectTo } });
    return signUpError ? failWith(signUpError) : sent("signup");
  };

  const sendResetLink = async (email: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: buildRedirectUrl("recovery") });
    return error ? failWith(error) : sent("reset");
  };

  const updatePassword = async (password: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return failWith(error);
    await navigateTo("/");
    return ok("Şifren güncellendi.");
  };

  // Only this device; signOut() without a scope would end every session.
  const signOut = async () => {
    await supabase.auth.signOut({ scope: "local" });
    clearNuxtData();
    // Back to each state's starting value rather than deleted: whatever is still on screen while the page turns to the
    // landing (the sidebar's unread count, the brief) would otherwise read undefined and throw mid-render
    clearNuxtState(undefined, { reset: true });
    // The desktop app has no landing of its own: it goes back to signing in
    await navigateTo(isElectron ? "/login" : "/");
  };

  // Others first, while this session can still tell those devices to check theirs (presence.client.ts); then this one.
  const signOutEverywhere = async (): Promise<AuthResult> => {
    const { error } = await supabase.auth.signOut({ scope: "others" });
    if (error) return fail(error.message);
    const orgId = me.value?.org_id;
    if (orgId)
      await supabase
        .channel(`workspace:presence:${orgId}`)
        .httpSend("signout", { userId: me.value?.auth_user_id })
        .catch(() => {});
    await signOut();
    return ok();
  };

  return { signInWithPassword, sendMagicLink, sendResetLink, updatePassword, signOut, signOutEverywhere };
};
