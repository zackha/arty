const ONBOARDING_PATH = "/onboarding";
const AUTH_PUBLIC_PATHS = new Set(["/login", "/confirm"]);

export default defineNuxtPlugin(() => {
  addRouteMiddleware(
    "onboarding-redirect",
    defineNuxtRouteMiddleware(async (to) => {
      if (AUTH_PUBLIC_PATHS.has(to.path)) return;

      const supabase = useSupabaseClient();
      const { data: userData, error: userError } = await supabase.auth.getUser();

      if (userError) {
        console.error("Onboarding middleware user check failed:", userError.message);
        return;
      }

      const userId = userData.user?.id;

      // Auth redirect is handled by @nuxtjs/supabase.
      if (!userId) return;

      const { data, error } = await supabase.from("users").select("auth_user_id").eq("auth_user_id", userId).maybeSingle();

      if (error) {
        console.error("Onboarding middleware users table check failed:", error.message);
        return;
      }

      const hasUserRow = Boolean(data);

      if (!hasUserRow && to.path !== ONBOARDING_PATH) {
        return navigateTo(ONBOARDING_PATH);
      }

      if (hasUserRow && to.path === ONBOARDING_PATH) {
        return navigateTo("/");
      }
    }),
    { global: true },
  );
});
