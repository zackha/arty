export default defineNuxtPlugin(() => {
  const supabase = useSupabaseClient();
  const rightPane = useState("right-pane", () => "tickets");
  const { me } = useWorkspace();
  const { activeId, meId, threads, loadThreads, refreshThreads, author, name, isGroupThread, findThreadIdByMessage, dropMessageState } = useMessages();
  const electron = window.electron;

  electron?.onOpenThread?.(({ threadId }) => threadId && ((rightPane.value = "messages"), (activeId.value = threadId)));

  watch(
    [() => me.value?.org_id ?? "", meId],
    async ([orgId, uid], _prev, onCleanup) => {
      if (!orgId || !uid) return;
      await loadThreads();
      const refresh = () => rightPane.value !== "messages" && refreshThreads();
      const notify = async (message: ChatMessage & { thread_id?: string }) => {
        if (!message.thread_id || message.author_id === uid) return;
        if (rightPane.value === "messages" && activeId.value === message.thread_id) return;
        const thread = threads.value.find((item) => item.id === message.thread_id) || (await loadThreads(true)).find((item) => item.id === message.thread_id);
        const sender = name(author(message.author_id));
        electron?.notifyMessage?.({
          threadId: message.thread_id,
          title: isGroupThread(thread) ? `${sender} · ${thread?.display_title || "Grup"}` : sender,
          body: message.body || "",
        });
      };

      const channel = supabase
        .channel(`chat:badge:${orgId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `org_id=eq.${orgId}` }, ({ new: message }) => {
          void notify(message as ChatMessage & { thread_id?: string });
          refresh();
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_message_attachments", filter: `org_id=eq.${orgId}` }, refresh)
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_messages", filter: `org_id=eq.${orgId}` }, ({ old }) => {
          const id = String(old.id || "");
          const threadId = String(old.thread_id || "");
          const resolved = id ? findThreadIdByMessage(id, threadId) : threadId;
          if (id && resolved) dropMessageState(resolved, id);
          refresh();
        })
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_threads" }, refresh)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_participants", filter: `org_id=eq.${orgId}` }, refresh)
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_participants", filter: `org_id=eq.${orgId}` }, refresh)
        .subscribe();

      onCleanup(() => {
        void supabase.removeChannel(channel);
      });
    },
    { immediate: true },
  );
});
