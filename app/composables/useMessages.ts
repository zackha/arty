// ── Module-level constants (never change, referenced by all consumers) ────────
export const PENDING_ID = "new:thread";
export const ICON_BUCKET = "chat-thread-icons" as const;
export const DEFAULT_GROUP_ICON = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><style>.bg{fill:#D2E8FE}.fg{fill:#0063CB}@media (prefers-color-scheme: dark){.bg{fill:#0A376A}.fg{fill:#D2E8FE}}</style><rect width="48" height="48" rx="14" class="bg"/><path class="fg" d="M17.822 21.678Q19.143 23 21 23t3.178-1.322T25.5 18.5t-1.322-3.178Q22.857 14 21 14t-3.178 1.322T16.5 18.5t1.322 3.178M12.66 32.34q.66.66 1.589.661h13.5q.928 0 1.59-.66.66-.662.66-1.59v-.9q0-.956-.492-1.758A3.3 3.3 0 0 0 28.2 26.87a16.7 16.7 0 0 0-3.544-1.308q-1.8-.435-3.656-.436-1.856 0-3.656.436T13.8 26.869a3.3 3.3 0 0 0-1.308 1.223A3.3 3.3 0 0 0 12 29.85v.9q0 .928.66 1.59m21.09.66h-2.392A4.16 4.16 0 0 0 32 30.75v-.9c0-1-.263-1.95-.788-2.804a5.3 5.3 0 0 0-1.675-1.713q.563.093 1.119.228 1.8.436 3.544 1.308.815.422 1.308 1.223.492.802.492 1.758v.9q0 .928-.661 1.59-.66.66-1.59.66M27 23a4.6 4.6 0 0 1-1.18-.147c1.105-1.211 1.68-2.692 1.68-4.353s-.575-3.142-1.68-4.353A4.6 4.6 0 0 1 27 14q1.856 0 3.178 1.322Q31.5 16.643 31.5 18.5t-1.322 3.178T27 23"/></svg>',
)}`;

// The thread list on its way: the page and the realtime channel ask for it together, and share the one request.
let threadsLoad: Promise<void> | null = null;
// When each thread's file links were signed. Every fetch signs them anew, and a new link is a new download for the
// browser (images load again): a thread keeps the links it has while they have more than half their time left.
const linksSignedAt = new Map<string, number>();

// ── Pure helpers, for the components that only need these ─────────────────────
export const userName = (user?: Person | null) => personName(user) || "İsimsiz";
// What a message says in one line, as markdown: a thread's preview, a quoted message.
export const messagePreview = (msg?: Pick<ChatMessage, "body" | "attachments" | "deleted_at"> | null) =>
  msg?.deleted_at ? "Bu mesaj silindi" : msg?.body?.trim() || (msg?.attachments?.length ? "Ekli mesaj" : "");

export const useMessages = () => {
  const { me, users, activeUsers } = useWorkspace();

  // ── Shared state (useState = SSR-safe singleton across all callers) ────────
  const threads = useState<ChatThread[]>("chat:threads", () => []);
  const messageMap = useState<Record<string, ChatMessage[]>>("chat:messages", () => ({}));
  const activeId = useState<string>("chat:activeId", () => "");
  const pending = useState<PendingMessageThread | null>("chat:pending", () => null);
  // IDs of optimistic messages currently in flight (waiting on server response).
  // Used by reconcile logic to avoid stomping mid-flight sends.
  const pendingOptimisticIds = useState<Set<string>>("chat:pendingOptimisticIds", () => new Set());

  // ── Computed ───────────────────────────────────────────────────────────────
  const meId = computed(() => me.value?.auth_user_id ?? "");
  const otherUsers = computed(() => activeUsers.value.filter((u) => u.auth_user_id !== meId.value));
  const usersById = computed(() => new Map(users.value.map((u) => [u.auth_user_id, u])));

  // ── Pure helpers ───────────────────────────────────────────────────────────
  const isPending = (id = activeId.value) => id === PENDING_ID;
  const isGroup = (thread?: ChatThread | null) => !!thread?.title?.trim() || (thread?.participant_user_ids?.length ?? 0) > 1;
  const threadTitle = (thread?: ChatThread | null) => thread?.display_title || "Sohbet";
  const threadAvatar = (thread?: ChatThread | null) =>
    isGroup(thread) ? (thread?.icon_path ?? null) : (users.value.find((u) => u.auth_user_id === thread?.participant_user_ids?.[0])?.avatar_path ?? null);
  const threadIconSrc = (thread?: ChatThread | null): string | null => {
    if (!isGroup(thread)) return null;
    if (thread?.id === PENDING_ID) return pending.value?.icon_src ?? DEFAULT_GROUP_ICON;
    return thread?.icon_path ? null : DEFAULT_GROUP_ICON;
  };
  const threadAvatarBucket = (thread?: ChatThread | null): typeof ICON_BUCKET | "user-avatars" => (isGroup(thread) ? ICON_BUCKET : "user-avatars");

  // ── Pending thread as ChatThread shape ────────────────────────────────────
  const pendingAsThread = (draft: PendingMessageThread): ChatThread => ({
    id: PENDING_ID,
    created_by: meId.value,
    title: draft.title,
    display_title: draft.display_title,
    icon_path: null,
    participant_user_ids: draft.participant_user_ids,
    last_message_at: draft.messages.at(-1)?.created_at ?? null,
    last_message_body: messagePreview(draft.messages.at(-1)),
    unread_count: 0,
    created_at: draft.created_at,
  });

  // ── Derived state ──────────────────────────────────────────────────────────
  const activeThread = computed<ChatThread | null>(
    () => threads.value.find((t) => t.id === activeId.value) ?? (isPending() && pending.value ? pendingAsThread(pending.value) : null),
  );
  const activeMessages = computed<ChatMessage[]>(() => (isPending() ? (pending.value?.messages ?? []) : (messageMap.value[activeId.value] ?? [])));
  const sortedThreads = computed(() =>
    [...threads.value, ...(pending.value ? [pendingAsThread(pending.value)] : [])].sort(
      (a, b) => new Date(b.last_message_at ?? b.created_at).getTime() - new Date(a.last_message_at ?? a.created_at).getTime(),
    ),
  );
  const unreadCount = computed(() => threads.value.reduce((n, t) => n + (t.unread_count ?? 0), 0));

  // ── Mutations ──────────────────────────────────────────────────────────────
  const messagesOf = (id: string): ChatMessage[] => (isPending(id) ? (pending.value?.messages ?? []) : (messageMap.value[id] ?? []));

  const setMessages = (id: string, items: ChatMessage[]) => {
    if (isPending(id)) {
      if (pending.value) pending.value.messages = items;
      return;
    }
    messageMap.value[id] = items;
  };

  const pushMessage = (threadId: string, msg: ChatMessage) => setMessages(threadId, [...messagesOf(threadId).filter((m) => m.id !== msg.id), msg]);

  const dropMessage = (threadId: string, messageId: string) =>
    setMessages(
      threadId,
      messagesOf(threadId).filter((m) => m.id !== messageId),
    );

  const patchMessage = (threadId: string, messageId: string, patch: Partial<ChatMessage>) => {
    const msgs = messagesOf(threadId);
    const i = msgs.findIndex((m) => m.id === messageId);
    if (i > -1) {
      const updated = [...msgs];
      updated[i] = { ...updated[i]!, ...patch };
      setMessages(threadId, updated);
    }
  };

  const patchThread = (id: string, patch: Partial<ChatThread>) => {
    const i = threads.value.findIndex((t) => t.id === id);
    if (i > -1) threads.value[i] = { ...threads.value[i]!, ...patch };
  };

  const syncPreview = (threadId: string, extra: Partial<ChatThread> = {}) => {
    const last = messagesOf(threadId).at(-1);
    patchThread(threadId, { last_message_body: messagePreview(last), last_message_at: last?.created_at ?? null, ...extra });
  };

  const hasThread = (id: string) => threads.value.some((t) => t.id === id);

  const removeThread = (id: string) => {
    threads.value = threads.value.filter((t) => t.id !== id);
    delete messageMap.value[id];
    if (activeId.value === id) activeId.value = threads.value[0]?.id ?? "";
  };

  const clearPending = () => {
    if (pending.value?.icon_src) URL.revokeObjectURL(pending.value.icon_src);
    pending.value = null;
  };

  // The thread a new chat with these people opens: one person without a group name is a direct chat, so their existing
  // one if there is one. Anything else becomes the draft, saved with its first message and titled as the server will
  // title it (the first three names). Returns its id.
  const startChat = (ids: string[], title?: string | null, iconFile?: File | null) => {
    const direct = ids.length === 1 && !title;
    const existing = direct ? threads.value.find((t) => !isGroup(t) && t.participant_user_ids?.[0] === ids[0]) : undefined;
    clearPending();
    if (existing) return existing.id;

    const icon = direct ? null : (iconFile ?? null);
    const firstThree = ids.flatMap((id) => usersById.value.get(id) ?? []).slice(0, 3);
    pending.value = {
      title: title || null,
      display_title: title || firstThree.map(userName).join(", ") || "Sohbet",
      participant_user_ids: ids,
      iconFile: icon,
      icon_src: icon ? URL.createObjectURL(icon) : null,
      messages: [],
      created_at: new Date().toISOString(),
    };
    return PENDING_ID;
  };

  // ── API ────────────────────────────────────────────────────────────────────
  const loaded = useState("chat:loaded", () => false);

  // A forced load (realtime reconciling) always asks again: a request sent before it may predate what it must catch up on.
  const loadThreads = async (force = false) => {
    if (!meId.value || (loaded.value && !force)) return;
    if (threadsLoad && !force) return threadsLoad;
    const load: Promise<void> = $fetch<ChatThread[]>("/api/chat/threads")
      .then((items) => {
        threads.value = items;
        loaded.value = true;
      })
      .finally(() => {
        if (threadsLoad === load) threadsLoad = null;
      });
    threadsLoad = load;
    return load;
  };

  // Links still fresh enough are kept (linksSignedAt); new files, and every file once they are not, take the new ones.
  const keepLinks = (threadId: string, items: ChatMessage[]) => {
    if (Date.now() - (linksSignedAt.get(threadId) ?? 0) > (SIGNED_URL_TTL * 1000) / 2) {
      linksSignedAt.set(threadId, Date.now());
      return items;
    }
    const known = new Map(messagesOf(threadId).flatMap((m) => m.attachments.map((a) => [a.path, a.url] as const)));
    return items.map((m) => (m.attachments.length ? { ...m, attachments: m.attachments.map((a) => ({ ...a, url: known.get(a.path) ?? a.url })) } : m));
  };

  const loadMessages = async (threadId: string) => {
    if (!threadId || isPending(threadId)) return messagesOf(threadId);
    const items = keepLinks(threadId, await $fetch<ChatMessage[]>(`/api/chat/threads/${threadId}/messages`));
    setMessages(threadId, items);
    return items;
  };

  const updateMessage = async (threadId: string, messageId: string, newBody: string) => {
    const updated = await $fetch<ChatMessage>(`/api/chat/threads/${threadId}/messages/${messageId}`, {
      method: "PATCH",
      body: { body: newBody },
    });
    patchMessage(threadId, messageId, { body: updated.body, edited_at: updated.edited_at });
    return updated;
  };

  // Gives a message one's reaction in place of the one given before (null takes it back): shown at once, and put back
  // as it was if the server refuses.
  const react = async (threadId: string, messageId: string, reaction: ReactionKey | null) => {
    const before = messagesOf(threadId).find((m) => m.id === messageId)?.reactions;
    if (!before) return;
    const others = before.filter((r) => r.user_id !== meId.value);
    patchMessage(threadId, messageId, { reactions: reaction ? [...others, { user_id: meId.value, reaction }] : others });
    try {
      await $fetch(`/api/chat/threads/${threadId}/messages/${messageId}/reaction`, { method: "POST", body: { reaction } });
    } catch {
      patchMessage(threadId, messageId, { reactions: before });
      push.error("Tepki kaydedilemedi.");
    }
  };

  return {
    threads,
    messageMap,
    activeId,
    pending,
    pendingOptimisticIds,
    meId,
    otherUsers,
    usersById,
    activeThread,
    activeMessages,
    sortedThreads,
    unreadCount,
    isPending,
    isGroup,
    userName,
    threadTitle,
    threadAvatar,
    threadIconSrc,
    threadAvatarBucket,
    messagePreview,
    pendingAsThread,
    messagesOf,
    setMessages,
    pushMessage,
    dropMessage,
    patchMessage,
    patchThread,
    syncPreview,
    hasThread,
    removeThread,
    clearPending,
    startChat,
    loadThreads,
    loadMessages,
    updateMessage,
    react,
  };
};
