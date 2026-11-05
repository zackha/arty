export default defineNuxtPlugin(() => {
  if (useDesktopPlatform().isQuickTicket) return;

  const pane = useState("pane");
  const { activeId, usersById, userName, isGroup, unreadCount } = useMessages();
  const { getPublicUrl } = useFileStorage();

  // Electron: unread count on the taskbar / Dock icon
  watch(unreadCount, (count) => window.electron?.setUnreadCount?.(count), { immediate: true });

  // Electron: open thread from native notification
  window.electron?.onOpenThread?.(({ threadId }) => {
    if (!threadId) return;
    pane.value = "messages";
    activeId.value = threadId;
    navigateTo("/messages");
  });

  // Electron: a reply typed into a message notification; realtime brings the sent message in, and replying reads the thread
  window.electron?.onReplyMessage?.(async ({ threadId, body }) => {
    await $fetch(`/api/chat/threads/${threadId}/messages`, { method: "POST", body: { body } });
    await $fetch(`/api/chat/threads/${threadId}/read`, { method: "POST" });
  });

  // Wire up the electron notify callback before starting the channel
  setChatNotifier((msg, thread) => {
    const author = usersById.value.get(msg.author_id);
    const sender = userName(author);
    window.electron?.notifyMessage?.({
      threadId: msg.thread_id,
      title: isGroup(thread) ? `${sender} · ${thread.display_title || "Grup"}` : sender,
      body: stripMarkdown(msg.body || ""),
      icon: getPublicUrl("user-avatars", author?.avatar_path),
    });
  });

  // Single shared chat channel — page just consumes shared state from useChatRealtime()
  startChatRealtime();
});
