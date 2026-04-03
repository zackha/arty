export type PendingMessageThread = {
  title: string | null;
  display_title: string;
  participant_user_ids: string[];
  iconFile: File | null;
  icon_src: string | null;
  messages: ChatMessage[];
  created_at: string;
};

export const useMessages = () => {
  const { me, users: workspaceUsers } = useWorkspace();

  const pendingId = "new:thread";
  const iconBucket = "chat-thread-icons" as const;
  const threads = useState<ChatThread[]>("chat:threads", () => []);
  const threadMessages = useState<Record<string, ChatMessage[]>>("chat:messages", () => ({}));
  const activeId = useState("chat:activeId", () => "");
  const pending = useState<PendingMessageThread | null>("chat:pending", () => null);

  const name = (user?: { first_name?: string | null; last_name?: string | null } | null) => `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() || "İsimsiz";
  const meId = computed(() => me.value?.auth_user_id ?? "");
  const usersById = computed(() => new Map(workspaceUsers.value.map((user) => [user.auth_user_id, user])));
  const users = computed(() => workspaceUsers.value.filter((user) => user.auth_user_id !== meId.value));
  const userNames = computed(() => new Map(users.value.map((user) => [user.auth_user_id, name(user)])));
  const isPending = (id = activeId.value) => id === pendingId;
  const isGroupThread = (thread?: ChatThread | null) => !!thread?.title?.trim() || (thread?.participant_user_ids?.length ?? 0) > 1;
  const title = (thread?: ChatThread | null) => thread?.display_title || "Sohbet";
  const author = (id?: string) => (id ? usersById.value.get(id) : undefined);
  const avatarPath = (thread?: ChatThread | null) =>
    isGroupThread(thread) ? thread?.icon_path || null : users.value.find((user) => user.auth_user_id === thread?.participant_user_ids?.[0])?.avatar_path || null;
  const avatarBucket = (thread?: ChatThread | null) => (isGroupThread(thread) ? iconBucket : "user-avatars");
  const pendingThread = (draft: PendingMessageThread): ChatThread => ({
    id: pendingId,
    title: draft.title,
    icon_path: null,
    display_title: draft.display_title,
    last_message_at: draft.messages.at(-1)?.created_at || null,
    last_message_body: draft.messages.at(-1)?.body || "",
    participant_user_ids: draft.participant_user_ids,
    unread_count: 0,
    created_at: draft.created_at,
  });
  const activeThread = computed<ChatThread | null>(
    () => threads.value.find((thread) => thread.id === activeId.value) ?? (isPending() && pending.value ? pendingThread(pending.value) : null),
  );
  const messages = computed<ChatMessage[]>({
    get: () => (isPending() ? (pending.value?.messages ?? []) : (threadMessages.value[activeId.value] ?? [])),
    set: (value) => {
      if (isPending()) {
        if (pending.value) pending.value.messages = value;
        return;
      }
      if (activeId.value) threadMessages.value[activeId.value] = value;
    },
  });
  const sortedThreads = computed(() =>
    [...threads.value, ...(pending.value?.messages.length ? [pendingThread(pending.value)] : [])].sort(
      (a, b) => new Date(b.last_message_at || b.created_at).getTime() - new Date(a.last_message_at || a.created_at).getTime(),
    ),
  );
  const unreadCount = computed(() => threads.value.reduce((total, thread) => total + (thread.unread_count ?? 0), 0));

  const setMessages = (id: string, value: ChatMessage[]) => (threadMessages.value[id] = value);
  const loadThreads = async () => {
    if (!meId.value) return threads.value;
    threads.value = await $fetch<ChatThread[]>("/api/chat/threads").catch(() => threads.value);
    return threads.value;
  };
  const itemsOf = (id: string) => (isPending(id) ? (pending.value?.messages ?? []) : (threadMessages.value[id] ?? []));
  const setItems = (id: string, value: ChatMessage[]) => (isPending(id) ? pending.value && (pending.value.messages = value) : setMessages(id, value));
  const patchThread = (id: string, next: Partial<ChatThread>) => {
    const index = threads.value.findIndex((thread) => thread.id === id);
    if (index > -1) threads.value[index] = { ...threads.value[index]!, ...next };
  };
  const removeThreadState = (id: string) => {
    threads.value = threads.value.filter((thread) => thread.id !== id);
    delete threadMessages.value[id];
    if (activeId.value !== id) return "";
    activeId.value = sortedThreads.value[0]?.id || "";
    return activeId.value;
  };
  const mergeMessage = (threadId: string, message: ChatMessage) => {
    setItems(threadId, [
      ...itemsOf(threadId).filter((item) => item.id !== message.id && !(item.id.startsWith("optimistic:") && item.author_id === message.author_id && item.body === message.body)),
      message,
    ]);
  };
  const clearPending = () => {
    if (pending.value?.icon_src) URL.revokeObjectURL(pending.value.icon_src);
    pending.value = null;
  };

  return {
    pendingId,
    iconBucket,
    threads,
    threadMessages,
    activeId,
    pending,
    meId,
    users,
    userNames,
    activeThread,
    messages,
    sortedThreads,
    unreadCount,
    name,
    title,
    author,
    isPending,
    isGroupThread,
    avatarPath,
    avatarBucket,
    loadThreads,
    setMessages,
    itemsOf,
    setItems,
    patchThread,
    removeThreadState,
    mergeMessage,
    clearPending,
  };
};
