export const useMessages = () => {
  const { me, users: workspaceUsers } = useWorkspace();

  const pendingId = "new:thread";
  const iconBucket = "chat-thread-icons" as const;
  const defaultGroupIconSrc = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><style>.bg{fill:#D2E8FE}.fg{fill:#0063CB}@media (prefers-color-scheme: dark){.bg{fill:#0A376A}.fg{fill:#D2E8FE}}</style><rect width="48" height="48" rx="14" class="bg"/><path class="fg" d="M17.822 21.678Q19.143 23 21 23t3.178-1.322T25.5 18.5t-1.322-3.178Q22.857 14 21 14t-3.178 1.322T16.5 18.5t1.322 3.178M12.66 32.34q.66.66 1.589.661h13.5q.928 0 1.59-.66.66-.662.66-1.59v-.9q0-.956-.492-1.758A3.3 3.3 0 0 0 28.2 26.87a16.7 16.7 0 0 0-3.544-1.308q-1.8-.435-3.656-.436-1.856 0-3.656.436T13.8 26.869a3.3 3.3 0 0 0-1.308 1.223A3.3 3.3 0 0 0 12 29.85v.9q0 .928.66 1.59m21.09.66h-2.392A4.16 4.16 0 0 0 32 30.75v-.9c0-1-.263-1.95-.788-2.804a5.3 5.3 0 0 0-1.675-1.713q.563.093 1.119.228 1.8.436 3.544 1.308.815.422 1.308 1.223.492.802.492 1.758v.9q0 .928-.661 1.59-.66.66-1.59.66M27 23a4.6 4.6 0 0 1-1.18-.147c1.105-1.211 1.68-2.692 1.68-4.353s-.575-3.142-1.68-4.353A4.6 4.6 0 0 1 27 14q1.856 0 3.178 1.322Q31.5 16.643 31.5 18.5t-1.322 3.178T27 23"/></svg>',
  )}`;
  const threads = useState<ChatThread[]>("chat:threads", () => []);
  const threadMessages = useState<Record<string, ChatMessage[]>>("chat:messages", () => ({}));
  const activeId = useState("chat:activeId", () => "");
  const pending = useState<PendingMessageThread | null>("chat:pending", () => null);
  const loaded = useState("chat:threads:loaded", () => false);
  let inflight: Promise<ChatThread[]> | null = null;
  let refreshQueued = false;
  let refreshTimer: ReturnType<typeof setTimeout> | null = null;

  const name = (user?: { first_name?: string | null; last_name?: string | null } | null) => `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() || "İsimsiz";
  const meId = computed(() => me.value?.auth_user_id ?? "");
  const usersById = computed(() => new Map(workspaceUsers.value.map((user) => [user.auth_user_id, user])));
  const users = computed(() => workspaceUsers.value.filter((user) => user.auth_user_id !== meId.value));
  const userNames = computed(() => new Map(users.value.map((user) => [user.auth_user_id, name(user)])));
  const previewOf = (message?: Pick<ChatMessage, "body" | "attachments"> | null) => message?.body?.trim() || (message?.attachments?.length ? "Ekli mesaj" : "");
  const isPending = (id = activeId.value) => id === pendingId;
  const isGroupThread = (thread?: ChatThread | null) => !!thread?.title?.trim() || (thread?.participant_user_ids?.length ?? 0) > 1;
  const title = (thread?: ChatThread | null) => thread?.display_title || "Sohbet";
  const author = (id?: string) => (id ? usersById.value.get(id) : undefined);
  const avatarPath = (thread?: ChatThread | null) =>
    isGroupThread(thread) ? thread?.icon_path || null : users.value.find((user) => user.auth_user_id === thread?.participant_user_ids?.[0])?.avatar_path || null;
  const groupIconSrc = (thread?: ChatThread | null) =>
    !isGroupThread(thread) ? null : thread?.id === pendingId ? pending.value?.icon_src || defaultGroupIconSrc : thread?.icon_path ? null : defaultGroupIconSrc;
  const avatarBucket = (thread?: ChatThread | null) => (isGroupThread(thread) ? iconBucket : "user-avatars");
  const pendingThread = (draft: PendingMessageThread): ChatThread => ({
    id: pendingId,
    title: draft.title,
    icon_path: null,
    display_title: draft.display_title,
    last_message_at: draft.messages.at(-1)?.created_at || null,
    last_message_body: previewOf(draft.messages.at(-1)),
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

  const itemsOf = (id: string) => (isPending(id) ? (pending.value?.messages ?? []) : (threadMessages.value[id] ?? []));
  const setMessages = (id: string, value: ChatMessage[]) => {
    if (isPending(id)) {
      if (pending.value) pending.value.messages = value;
      return;
    }
    threadMessages.value[id] = value;
  };
  const pushMessage = (id: string, message: ChatMessage) => {
    const existing = itemsOf(id).find((item) => item.id === message.id);
    const nextMessage =
      existing?.attachments?.some((attachment) => attachment.url)
        ? {
            ...message,
            attachments: (message.attachments || []).map((attachment, index) => {
              const local = existing.attachments?.[index];
              return local?.url ? { ...attachment, id: local.id, url: local.url } : attachment;
            }),
          }
        : message;

    setMessages(id, [
      ...itemsOf(id).filter(
        (item) =>
          item.id !== message.id &&
          !(
            item.id.startsWith("optimistic:") &&
            item.author_id === message.author_id &&
            item.body === message.body &&
            (item.attachments?.length ?? 0) === (message.attachments?.length ?? 0)
          ),
      ),
      nextMessage,
    ]);
  };
  const dropMessageState = (threadId: string, messageId: string) =>
    setMessages(
      threadId,
      itemsOf(threadId).filter((message) => message.id !== messageId),
    );
  const findThreadIdByMessage = (messageId: string, fallback = "") =>
    fallback || Object.entries(threadMessages.value).find(([, items]) => items.some((item) => item.id === messageId))?.[0] || "";
  const patchThread = (id: string, next: Partial<ChatThread>) => {
    const index = threads.value.findIndex((thread) => thread.id === id);
    if (index > -1) threads.value[index] = { ...threads.value[index]!, ...next };
  };
  const syncThreadPreview = (threadId: string, next: Partial<ChatThread> = {}) => {
    const last = itemsOf(threadId).at(-1);
    patchThread(threadId, { last_message_body: previewOf(last), last_message_at: last?.created_at || null, ...next });
  };
  const removeThreadState = (id: string) => {
    threads.value = threads.value.filter((thread) => thread.id !== id);
    delete threadMessages.value[id];
    if (activeId.value !== id) return "";
    activeId.value = sortedThreads.value[0]?.id || "";
    return activeId.value;
  };

  const loadThreads = async (force = false) => {
    if (!meId.value) return threads.value;
    if (inflight) {
      refreshQueued ||= force;
      await inflight;
      if (!refreshQueued || !force) return threads.value;
      refreshQueued = false;
    }
    if (loaded.value && !force) return threads.value;
    inflight = $fetch<ChatThread[]>("/api/chat/threads").then((data) => ((threads.value = data), (loaded.value = true), threads.value));
    try {
      return await inflight;
    } finally {
      inflight = null;
    }
  };
  const refreshThreads = () => {
    if (refreshTimer) return;
    refreshTimer = setTimeout(() => {
      refreshTimer = null;
      void loadThreads(true);
    }, 16);
  };
  const clearPending = () => {
    if (pending.value?.icon_src) URL.revokeObjectURL(pending.value.icon_src);
    pending.value = null;
  };

  return {
    pendingId,
    iconBucket,
    defaultGroupIconSrc,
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
    groupIconSrc,
    avatarPath,
    avatarBucket,
    loadThreads,
    refreshThreads,
    findThreadIdByMessage,
    dropMessageState,
    pushMessage,
    syncThreadPreview,
    setMessages,
    itemsOf,
    patchThread,
    removeThreadState,
    clearPending,
  };
};
