const PROTECTED_PATHS = new Set(["/messages", "/notes", "/brief", "/onboarding"]);
const isProtected = (path: string) => PROTECTED_PATHS.has(path) || path.startsWith("/ticket/");

export default defineNuxtRouteMiddleware((to) => {
  const user = useSupabaseUser();
  const isRecovery = String(to.query.mode || "").toLowerCase() === "recovery";
  const onboardingDone = Boolean(user.value?.user_metadata?.onboarding_done);

  if (!user.value) {
    if (isProtected(to.path)) return navigateTo("/login");
    return;
  }

  if (to.path === "/login" && !isRecovery) {
    if (!onboardingDone) return navigateTo("/onboarding");
    return navigateTo("/");
  }

  if (to.path === "/onboarding" && onboardingDone) {
    return navigateTo("/");
  }

  if (to.path === "/" && !onboardingDone) {
    return navigateTo("/onboarding");
  }
});
