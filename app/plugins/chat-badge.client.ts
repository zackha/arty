export default defineNuxtPlugin(() => {
  const supabase = useSupabaseClient();
  const rightPane = useState("right-pane", () => "tickets");
  const { me } = useWorkspace();
  const { meId, loadThreads } = useMessages();

  watch(
    [() => me.value?.org_id ?? "", meId],
    async ([orgId, uid], _prev, onCleanup) => {
      if (!orgId || !uid) return;
      await loadThreads();
      const refresh = () => rightPane.value !== "messages" && void loadThreads();

      const channel = supabase
        .channel(`chat:badge:${orgId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `org_id=eq.${orgId}` }, refresh)
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_threads" }, refresh)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_participants" }, refresh)
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_participants" }, refresh)
        .subscribe();

      onCleanup(() => {
        void supabase.removeChannel(channel);
      });
    },
    { immediate: true },
  );
});
