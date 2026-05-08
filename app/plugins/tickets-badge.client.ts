export default defineNuxtPlugin(() => {
  const supabase = useSupabaseClient();
  const pane = useState<string>("pane");
  const { me } = useWorkspace();
  const { refreshList, removeFromList } = useTickets();

  watch(
    [() => me.value?.org_id ?? "", pane],
    ([orgId, currentPane], _prev, onCleanup) => {
      if (!orgId || currentPane === "tickets") return;

      const uid = me.value?.auth_user_id ?? "";

      const channel = supabase
        .channel(`tickets:badge:${orgId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "tickets", filter: `org_id=eq.${orgId}` }, ({ new: t }) => {
          if (String(t.created_by ?? "") !== uid) void refreshList().catch(() => {});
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
