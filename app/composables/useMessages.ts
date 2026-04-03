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
  const users = computed(() => workspaceUsers.value.filter((user) => user.auth_user_id !== meId.value));
  const userNames = computed(() => new Map(users.value.map((user) => [user.auth_user_id, name(user)])));
  const isPending = (id = activeId.value) => id === pendingId;
  const isGroupThread = (thread?: ChatThread | null) => !!thread?.title?.trim() || (thread?.participant_user_ids?.length ?? 0) > 1;
  const title = (thread?: ChatThread | null) => thread?.display_title || "Sohbet";
  const author = (id?: string) => users.value.find((user) => user.auth_user_id === id);
  const avatarPath = (thread?: ChatThread | null) =>
    isGroupThread(thread) ? thread?.icon_path || null : users.value.find((user) => user.auth_user_id === thread?.participant_user_ids?.[0])?.avatar_path || null;
  const avatarBucket = (thread?: ChatThread | null) => (isGroupThread(thread) ? iconBucket : "user-avatars");
  const activeThread = computed<ChatThread | null>(
    () =>
      threads.value.find((thread) => thread.id === activeId.value) ??
      (!isPending() || !pending.value
        ? null
        : {
            id: pendingId,
            title: pending.value.title,
            icon_path: null,
            display_title: pending.value.display_title,
            last_message_at: pending.value.messages.at(-1)?.created_at || null,
            last_message_body: pending.value.messages.at(-1)?.body || "",
            participant_user_ids: pending.value.participant_user_ids,
            unread_count: 0,
            created_at: pending.value.created_at,
          }),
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
    [
      ...threads.value,
      ...(pending.value?.messages.length
        ? [
            {
              id: pendingId,
              title: pending.value.title,
              icon_path: null,
              display_title: pending.value.display_title,
              last_message_at: pending.value.messages.at(-1)?.created_at || null,
              last_message_body: pending.value.messages.at(-1)?.body || "",
              participant_user_ids: pending.value.participant_user_ids,
              unread_count: 0,
              created_at: pending.value.created_at,
            } satisfies ChatThread,
          ]
        : []),
    ].sort((a, b) => new Date(b.last_message_at || b.created_at).getTime() - new Date(a.last_message_at || a.created_at).getTime()),
  );

  const setMessages = (id: string, value: ChatMessage[]) => (threadMessages.value[id] = value);
  const dropMessages = (id: string) => delete threadMessages.value[id];
  const itemsOf = (id: string) => (isPending(id) ? (pending.value?.messages ?? []) : (threadMessages.value[id] ?? []));
  const setItems = (id: string, value: ChatMessage[]) => (isPending(id) ? pending.value && (pending.value.messages = value) : setMessages(id, value));
  const patchThread = (id: string, next: Partial<ChatThread>) => {
    const index = threads.value.findIndex((thread) => thread.id === id);
    if (index > -1) threads.value[index] = { ...threads.value[index]!, ...next };
  };
  const updateParticipants = (threadId: string, apply: (ids: string[]) => string[]) => {
    patchThread(threadId, { participant_user_ids: apply(threads.value.find((thread) => thread.id === threadId)?.participant_user_ids ?? []) });
  };
  const removeThreadState = (id: string) => {
    threads.value = threads.value.filter((thread) => thread.id !== id);
    dropMessages(id);
    if (activeId.value !== id) return "";
    activeId.value = sortedThreads.value[0]?.id || "";
    return activeId.value;
  };
  const mergeMessage = (threadId: string, message: ChatMessage) => {
    const items = itemsOf(threadId);
    const optimistic = items.find((item) => item.id.startsWith("optimistic:") && item.author_id === message.author_id && item.body === message.body);
    setItems(
      threadId,
      optimistic
        ? items.map((item) => (item.id === optimistic.id ? message : item)).filter((item, index, array) => array.findIndex((x) => x.id === item.id) === index)
        : [...items.filter((item) => item.id !== message.id), message],
    );
  };
  const messageThreadId = (messageId: string, threadId = "") =>
    threadId || Object.entries(threadMessages.value).find(([, items]) => items.some((item) => item.id === messageId))?.[0] || "";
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
    name,
    title,
    author,
    isPending,
    isGroupThread,
    avatarPath,
    avatarBucket,
    setMessages,
    itemsOf,
    setItems,
    patchThread,
    updateParticipants,
    removeThreadState,
    mergeMessage,
    messageThreadId,
    clearPending,
  };
};
