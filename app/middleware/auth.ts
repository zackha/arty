export default defineNuxtRouteMiddleware(async (to) => {
  const supabase = useSupabaseClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) return navigateTo("/login");
  if (to.path === "/onboarding" && data.user.user_metadata?.onboarding_done) return navigateTo("/");
});
