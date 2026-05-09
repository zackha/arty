export default defineNuxtPlugin(() => {
  const pane = useState("pane");
  const { activeId, usersById, userName, isGroup } = useMessages();

  // Electron: open thread from native notification
  window.electron?.onOpenThread?.(({ threadId }) => {
    if (!threadId) return;
    pane.value = "messages";
    activeId.value = threadId;
    navigateTo("/messages");
  });

  // Wire up the electron notify callback before starting the channel
  setChatNotifier((msg, thread) => {
    const sender = userName(usersById.value.get(msg.author_id));
    window.electron?.notifyMessage?.({
      threadId: msg.thread_id,
      title: isGroup(thread) ? `${sender} · ${thread.display_title || "Grup"}` : sender,
      body: msg.body || "",
    });
  });

  // Single shared chat channel — page just consumes shared state from useChatRealtime()
  startChatRealtime();
});
