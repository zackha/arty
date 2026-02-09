type NextRoute = "/" | "/onboarding";

const statusOf = (error: any) => Number(error?.statusCode ?? error?.status ?? error?.response?.status ?? error?.data?.statusCode ?? 0);
const appOrigin = () => (process.client ? window.location.origin : useRequestURL().origin);
const isRecoveryQuery = (mode: unknown) => (Array.isArray(mode) ? mode[0] : mode) === "recovery";

export const useAuth = () => {
  const supabase = useSupabaseClient();
  const user = useSupabaseUser();
  const workspace = useWorkspace();

  const isAuthenticated = computed(() => Boolean(user.value));
  const userId = computed(() => user.value?.id ?? null);

  const normalizeEmail = (email: string) => email.trim().toLowerCase();

  const resolvePostAuthRoute = async (): Promise<NextRoute> => {
    try {
      await workspace.ensure();
    } catch (error: any) {
      if (statusOf(error) === 404) return "/onboarding";
      throw error;
    }

    return workspace.me.value ? "/" : "/onboarding";
  };

  const redirectAfterAuth = async () => {
    await navigateTo(await resolvePostAuthRoute());
  };

  const signInWithPassword = async (email: string, password: string): Promise<string | null> => {
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (!signInError) return null;

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${appOrigin()}/confirm` },
    });

    if (signUpError) throw signInError;

    const identities = signUpData.user?.identities ?? [];
    if (!identities.length) {
      throw new Error("Bu email zaten kayıtlı. Şifreni kontrol et.");
    }

    if (!signUpData.session) {
      return "Kayıt oluşturuldu. Email doğrulama linkini kontrol et.";
    }

    return null;
  };

  const sendMagicLink = async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${appOrigin()}/confirm`,
      },
    });

    if (error) throw error;
  };

  const sendResetLink = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${appOrigin()}/confirm?mode=recovery`,
    });

    if (error) throw error;
  };

  const updatePassword = async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;

    workspace.reset();
    await navigateTo("/login");
  };

  const handleConfirmRoute = async (mode: unknown) => {
    if (!isAuthenticated.value) {
      await navigateTo("/login");
      return;
    }

    if (isRecoveryQuery(mode)) {
      await navigateTo("/login?mode=recovery");
      return;
    }

    await redirectAfterAuth();
  };

  return {
    user,
    userId,
    isAuthenticated,
    normalizeEmail,
    signInWithPassword,
    sendMagicLink,
    sendResetLink,
    updatePassword,
    signOut,
    resolvePostAuthRoute,
    redirectAfterAuth,
    handleConfirmRoute,
  };
};
