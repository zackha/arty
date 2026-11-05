export default defineNuxtPlugin(() => {
  if (useDesktopPlatform().isQuickTicket) return;

  const supabase = useSupabaseClient();
  const pane = useState<string>("pane");
  const { me } = useWorkspace();
  const { refreshList, removeFromList } = useTickets();

  watch(
    [() => me.value?.org_id ?? "", pane],
    ([orgId, currentPane], _prev, onCleanup) => {
      if (!orgId || currentPane === "tickets") return;

      const channel = supabase
        .channel(`tickets:badge:${orgId}`)
        // The person's own new tickets too: one made in the quick ticket window or on another device isn't listed yet.
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "tickets", filter: `org_id=eq.${orgId}` }, () => {
          void refreshList().catch(() => {});
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "tickets", filter: `org_id=eq.${orgId}` }, () => {
          void refreshList().catch(() => {});
        })
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "tickets", filter: `org_id=eq.${orgId}` }, ({ old: t }) => {
          const id = String(t.id ?? "");
          if (id) removeFromList(id);
        })
        .subscribe();

      onCleanup(() => supabase.removeChannel(channel));
    },
    { immediate: true },
  );
});
