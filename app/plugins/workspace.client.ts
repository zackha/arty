export default defineNuxtPlugin(() => {
  const user = useSupabaseUser();
  const { load, reset } = useWorkspace();

  watch(
    user,
    (u, prev) => {
      if (u && !prev) void load();
      if (!u && prev) reset();
    },
    { immediate: true },
  );
});
