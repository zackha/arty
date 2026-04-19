export default defineNuxtPlugin(() => {
  const supabase = useSupabaseClient();
  const pane = useState("pane");
  const { me } = useWorkspace();
  const { activeId, meId, threads, loadThreads, usersById, userName, isGroup, dropMessage } = useMessages();

  // ── Electron: open thread from native notification ─────────────────
  window.electron?.onOpenThread?.(({ threadId }) => {
    if (!threadId) return;
    pane.value = "messages";
    activeId.value = threadId;
    navigateTo("/messages");
  });

  // ── Realtime badge + notifications ────────────────────────────────
  watch(
    [() => me.value?.org_id ?? "", meId],
    async ([orgId, uid], _prev, onCleanup) => {
      if (!orgId || !uid) return;

      await loadThreads();

      const isViewing = (threadId: string) => pane.value === "messages" && activeId.value === threadId;

      const notify = async (msg: ChatMessage & { thread_id?: string }) => {
        if (!msg.thread_id || msg.author_id === uid || isViewing(msg.thread_id)) return;
        let thread = threads.value.find((t) => t.id === msg.thread_id);
        if (!thread) {
          await loadThreads(true);
          thread = threads.value.find((t) => t.id === msg.thread_id);
        }
        if (!thread) return;
        const sender = userName(usersById.value.get(msg.author_id));
        window.electron?.notifyMessage?.({
          threadId: msg.thread_id,
          title: isGroup(thread) ? `${sender} · ${thread.display_title || "Grup"}` : sender,
          body: msg.body || "",
        });
      };

      const refresh = () => {
        if (pane.value !== "messages") void loadThreads(true);
      };

      const { messageMap } = useMessages();
      const onDeleted = ({ old: m }: { old: Record<string, unknown> }) => {
        const id = String(m.id ?? "");
        // thread_id may be absent with REPLICA IDENTITY DEFAULT — scan messageMap as fallback
        let threadId = String(m.thread_id ?? "");
        if (!threadId && id) {
          for (const [tid, msgs] of Object.entries(messageMap.value)) {
            if (msgs.some((x) => x.id === id)) {
              threadId = tid;
              break;
            }
          }
        }
        if (id && threadId) dropMessage(threadId, id);
        refresh();
      };

      const channel = supabase
        .channel(`chat:badge:${orgId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `org_id=eq.${orgId}` }, ({ new: msg }) => {
          void notify(msg as ChatMessage & { thread_id?: string });
          refresh();
        })
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_messages", filter: `org_id=eq.${orgId}` }, onDeleted)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_message_attachments", filter: `org_id=eq.${orgId}` }, refresh)
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_threads" }, refresh)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_participants", filter: `org_id=eq.${orgId}` }, refresh)
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_participants", filter: `org_id=eq.${orgId}` }, refresh)
        .subscribe();

      onCleanup(() => supabase.removeChannel(channel));
    },
    { immediate: true },
  );
});
