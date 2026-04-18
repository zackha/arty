export default defineNuxtPlugin(() => {
  const supabase = useSupabaseClient();
  const pane = useState("pane");
  const { me } = useWorkspace();
  const { activeId, meId, threads, loadThreads, refreshThreads, author, name, isGroupThread, findThreadIdByMessage, dropMessageState } = useMessages();

  window.electron?.onOpenThread?.(({ threadId }) => {
    if (!threadId) return;
    pane.value = "messages";
    activeId.value = threadId;
    navigateTo("/messages");
  });

  watch(
    [() => me.value?.org_id ?? "", meId],
    async ([orgId, uid], _prev, onCleanup) => {
      if (!orgId || !uid) return;

      await loadThreads();

      const isViewing = (threadId: string) => pane.value === "messages" && activeId.value === threadId;

      const notify = async (message: ChatMessage & { thread_id?: string }) => {
        if (!message.thread_id || message.author_id === uid || isViewing(message.thread_id)) return;
        const thread = threads.value.find((t) => t.id === message.thread_id) ?? (await loadThreads(true)).find((t) => t.id === message.thread_id);
        const sender = name(author(message.author_id));
        window.electron?.notifyMessage?.({
          threadId: message.thread_id,
          title: isGroupThread(thread) ? `${sender} · ${thread?.display_title || "Grup"}` : sender,
          body: message.body || "",
        });
      };

      const refresh = () => pane.value !== "messages" && refreshThreads();

      const onMessageDeleted = ({ old }: { old: Record<string, unknown> }) => {
        const id = String(old["id"] || "");
        const threadId = String(old["thread_id"] || "");
        if (id) dropMessageState(findThreadIdByMessage(id, threadId), id);
        refresh();
      };

      const channel = supabase
        .channel(`chat:badge:${orgId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `org_id=eq.${orgId}` }, ({ new: msg }) => {
          void notify(msg as ChatMessage & { thread_id?: string });
          refresh();
        })
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_messages", filter: `org_id=eq.${orgId}` }, onMessageDeleted)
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
