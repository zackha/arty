const appOrigin = () => (process.client ? window.location.origin : useRequestURL().origin);

export const useAuth = () => {
  const supabase = useSupabaseClient();
  const user = useSupabaseUser();
  const workspace = useWorkspace();

  const isAuthenticated = computed(() => Boolean(user.value));
  const userId = computed(() => user.value?.sub ?? null);

  const normalizeEmail = (email: string) => email.trim().toLowerCase();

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
      redirectTo: `${appOrigin()}/confirm`,
    });

    if (error) throw error;
  };

  const updatePassword = async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    workspace.reset();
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
  };
};
