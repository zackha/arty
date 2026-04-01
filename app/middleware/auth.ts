export default defineNuxtRouteMiddleware(async (to) => {
  const supabase = useSupabaseClient();
  const workspace = useWorkspace();
  const { data } = await supabase.auth.getUser();
  const isRecovery = String(to.query.mode || "").toLowerCase() === "recovery";
  const onboardingDone = Boolean(data.user?.user_metadata?.onboarding_done);

  if (!data.user) {
    if (to.path === "/onboarding") return navigateTo("/login");
    return;
  }

  if (to.path === "/login" && !isRecovery) {
    if (!onboardingDone) return navigateTo("/onboarding");
    await workspace.ensure();
    return navigateTo("/");
  }

  if (to.path === "/onboarding" && onboardingDone) {
    await workspace.ensure();
    return navigateTo("/");
  }

  if (to.path === "/") {
    if (!onboardingDone) return navigateTo("/onboarding");
    await workspace.ensure();
  }
});
