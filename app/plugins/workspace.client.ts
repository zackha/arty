export default defineNuxtPlugin(() => {
  const user = useSupabaseUser();
  const { load, reset } = useWorkspace();
  useWorkspacePresence();

  watch(
    user,
    (u, prev) => {
      const onboarded = (x: typeof u | undefined) => Boolean(x?.user_metadata?.onboarding_done);
      if (u && onboarded(u) && (u.id !== prev?.id || !onboarded(prev))) void load();
      if (!u && prev) reset();
    },
    { immediate: true },
  );
});
