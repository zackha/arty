export default defineNuxtPlugin(() => {
  const user = useSupabaseUser();
  const supabase = useSupabaseClient();
  const router = useRouter();
  const { load, reset } = useWorkspace();
  const { isElectron, isQuickTicket } = useDesktopPlatform();

  watch(
    user,
    (u, prev) => {
      const onboarded = (x: typeof u | undefined) => Boolean(x?.user_metadata?.onboarding_done);
      if (u && onboarded(u) && (u.id !== prev?.id || !onboarded(prev))) void load();
      // Signed out here or from another device: pages that need an account are left for the landing page, or in the
      // desktop app for signing in again. The quick ticket window stays, saying where to sign in.
      if (!u && prev) {
        reset();
        if (!isQuickTicket) void router.push(isElectron ? "/login" : "/");
      }
    },
    { immediate: true },
  );

  // A sign-out from another device missed while this one slept or was offline is noticed on coming back.
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && user.value && void supabase.auth.getUser());
});
