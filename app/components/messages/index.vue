<script setup lang="ts">
useAppTitle("Mesajlar");

const { me } = useWorkspace();
const {
  pendingId,
  pending,
  threads,
  threadMessages,
  activeId,
  meId,
  userNames,
  activeThread,
  messages,
  sortedThreads,
  loadThreads,
  refreshThreads,
  name,
  title,
  author,
  isPending,
  isGroupThread,
  groupIconSrc,
  avatarPath,
  avatarBucket,
  findThreadIdByMessage,
  dropMessageState,
  pushMessage,
  syncThreadPreview,
  setMessages,
  itemsOf,
  patchThread,
  removeThreadState,
  clearPending,
  previewOf,
} = useMessages();
const { removeFromBucket, uploadChatThreadIcon, prepareChatAttachmentUploads, uploadPreparedChatAttachments } = useFileStorage();
const supabase = useSupabaseClient();
const createOpen = ref(false);
const settingsOpen = ref(false);
const input = ref("");
const files = ref<File[]>([]);
const typingByThread = ref<Record<string, string>>({});
const detailEl = ref<{ scrollToBottom: () => Promise<void>; focus: () => Promise<void> } | null>(null);
const orgId = computed(() => me.value?.org_id ?? "");
const revokeAttachments = (attachments: Array<{ url?: string | null }> = []) => attachments.forEach((attachment) => attachment.url && URL.revokeObjectURL(attachment.url));

const typingText = (thread?: ChatThread | null, inList = false) => {
  const userId = thread && (!inList || thread.id !== activeId.value) ? typingByThread.value[thread.id] : "";
  return !userId ? "" : isGroupThread(thread) ? `${userNames.value.get(userId) ?? "İsimsiz"} yazıyor...` : "yazıyor...";
};

let channel: ReturnType<typeof supabase.channel> | null = null;
let typingTimer: ReturnType<typeof setTimeout> | null = null;
let readTimer: ReturnType<typeof setTimeout> | null = null;
let pendingThreadPromise: Promise<{ id: string; iconPath: string | null }> | null = null;
const messageLoads = new Map<string, Promise<ChatMessage[]>>();
const typingSeenTimers = new Map<string, ReturnType<typeof setTimeout>>();
const localDeletes = new Set<string>();
let lastReadKey = "";
let typingSent = false;
const hasThread = (id: string) => threads.value.some((thread) => thread.id === id);
const clearTyping = (threadId?: string) => {
  if (!threadId) {
    for (const timer of typingSeenTimers.values()) clearTimeout(timer);
    typingSeenTimers.clear();
    typingByThread.value = {};
    return;
  }
  const next = { ...typingByThread.value };
  delete next[threadId];
  typingByThread.value = next;
  const timer = typingSeenTimers.get(threadId);
  if (timer) clearTimeout(timer);
  typingSeenTimers.delete(threadId);
};

const sendTyping = (value: boolean, threadId = activeId.value) => {
  if (!channel || !threadId || !meId.value || isPending(threadId)) return;
  typingSent = value;
  void channel.send({ type: "broadcast", event: "typing", payload: { threadId, userId: meId.value, value } });
};

const stopTyping = (threadId = activeId.value) => {
  if (typingTimer) clearTimeout(typingTimer);
  if (!typingSent) return;
  sendTyping(false, threadId);
};

const scroll = async () => await detailEl.value?.scrollToBottom();
const focusInput = async () => await detailEl.value?.focus();

const openDmRequest = useState("chat:open-dm", () => "");
watch(
  openDmRequest,
  async (id) => {
    if (!id) return;
    openDmRequest.value = "";
    await nextTick();
    await open(id, true);
  },
  { immediate: true },
);
const threadUnread = (id: string) => Number(threads.value.find((thread) => thread.id === id)?.unread_count ?? 0);

const ensurePendingThread = async (draft: PendingMessageThread) => {
  pendingThreadPromise ??= (async () => {
    const thread = await $fetch<{ id: string }>("/api/chat/threads", { method: "POST", body: { participantIds: draft.participant_user_ids, title: draft.title } });
    const iconPath = isGroupThread(activeThread.value) && draft.iconFile && orgId.value ? await uploadChatThreadIcon(orgId.value, draft.iconFile, thread.id) : null;
    if (iconPath) await $fetch<void>(`/api/chat/threads/${thread.id}`, { method: "PATCH", body: { iconPath } });
    return { id: thread.id, iconPath };
  })();

  try {
    return await pendingThreadPromise;
  } finally {
    pendingThreadPromise = null;
  }
};

const dropThread = async (id: string) => {
  const nextId = removeThreadState(id);
  if (nextId) await open(nextId);
};

const loadMessages = async (threadId: string, force = false) => {
  if (!threadId || isPending(threadId)) return itemsOf(threadId);
  if (!force && threadMessages.value[threadId]) return threadMessages.value[threadId];
  const current = messageLoads.get(threadId);
  if (current) return await current;

  const request = $fetch<ChatMessage[]>(`/api/chat/threads/${threadId}/messages`).catch(() => itemsOf(threadId));
  messageLoads.set(threadId, request);

  try {
    const items = await request;
    setMessages(threadId, items);
    return items;
  } finally {
    messageLoads.delete(threadId);
  }
};

const remove = async () => {
  const id = activeId.value;
  if (!id || !confirm("Bu sohbet silinsin mi?")) return;
  if (isPending(id)) {
    clearPending();
    activeId.value = sortedThreads.value[0]?.id || "";
    if (activeId.value && !threadMessages.value[activeId.value]) await open(activeId.value);
    return;
  }
  await $fetch(`/api/chat/threads/${id}`, { method: "DELETE" });
  await dropThread(id);
};

const open = async (id: string, focus = false) => {
  if (!id) return;
  stopTyping();
  activeId.value = id;
  if (isPending(id)) return void (focus && (await focusInput()));
  if (threadMessages.value[id] && !threadUnread(id)) {
    syncThreadPreview(id, { unread_count: 0 });
    await scroll();
    read(id);
    if (focus) await focusInput();
    return;
  }
  await loadMessages(id, true);
  if (activeId.value !== id) return;
  syncThreadPreview(id, { unread_count: 0 });
  await scroll();
  read(id);
  if (focus) await focusInput();
};

const load = async (force = false) => {
  if (!meId.value) return;
  await loadThreads(force);
  if (activeId.value && !isPending() && !threads.value.some((thread) => thread.id === activeId.value))
    activeId.value = pending.value ? pendingId : sortedThreads.value[0]?.id || "";
  const id = activeId.value;
  if (!id || isPending(id)) return;
  if (!threadMessages.value[id] || threadUnread(id)) return void (await open(id));
  syncThreadPreview(id, { unread_count: 0 });
  read(id);
};

const send = async () => {
  const id = activeId.value;
  const body = input.value.trim();
  const pickedFiles = [...files.value];
  if (!id || (!body && !pickedFiles.length)) return;
  const messageId = crypto.randomUUID();
  const localAttachments = pickedFiles.map((file) => ({
    id: `local-${crypto.randomUUID()}`,
    path: "",
    name: file.name,
    size: file.size,
    mime: file.type || undefined,
    url: file.type.startsWith("image/") ? URL.createObjectURL(file) : "",
  }));
  const optimistic = { id: messageId, author_id: meId.value, body, attachments: localAttachments, created_at: new Date().toISOString(), read_by: [] as ChatMessageRead[] };
  input.value = "";
  files.value = [];
  stopTyping();
  setMessages(id, [...itemsOf(id), optimistic]);
  if (!isPending(id)) syncThreadPreview(id, { unread_count: 0 });
  await scroll();
  let uploaded: ChatAttachmentUpload[] = [];
  try {
    const draft = isPending(id) ? pending.value : null;
    const pendingThread = draft ? await ensurePendingThread(draft) : null;
    if (pickedFiles.length) {
      if (!orgId.value) throw new Error("Missing org");
      uploaded = await uploadPreparedChatAttachments(prepareChatAttachmentUploads(orgId.value, pendingThread?.id ?? id, messageId, pickedFiles));
    }

    if (draft && pendingThread) {
      const thread = pendingThread;
      const message = await $fetch<ChatMessage>(`/api/chat/threads/${thread.id}/messages`, { method: "POST", body: { id: messageId, body, attachments: uploaded } });
      if (!hasThread(thread.id)) {
        threads.value = [
          { ...draft, id: thread.id, icon_path: thread.iconPath, last_message_at: message.created_at, last_message_body: previewOf(message), unread_count: 0 },
          ...threads.value,
        ];
      }
      setMessages(thread.id, [...(threadMessages.value[thread.id] ?? []), ...draft.messages]);
      dropMessageState(thread.id, optimistic.id);
      pushMessage(thread.id, message);
      syncThreadPreview(thread.id, { unread_count: 0 });
      if (pending.value === draft) {
        clearPending();
        activeId.value = thread.id;
      }
      revokeAttachments(localAttachments);
      await scroll();
      return;
    }

    const message = await $fetch<ChatMessage>(`/api/chat/threads/${id}/messages`, { method: "POST", body: { id: messageId, body, attachments: uploaded } });
    pushMessage(id, message);
    syncThreadPreview(id, { unread_count: 0 });
    revokeAttachments(localAttachments);
  } catch {
    if (uploaded.length)
      await removeFromBucket(
        "chat-attachments",
        uploaded.map((attachment) => attachment.path),
      ).catch(() => {});
    input.value = body;
    files.value = pickedFiles;
    revokeAttachments(localAttachments);
    dropMessageState(id, optimistic.id);
    if (!isPending(id)) syncThreadPreview(id, { unread_count: 0 });
  }
};

const removeMessage = async (messageId: string) => {
  const threadId = activeId.value;
  if (!threadId || !confirm("Bu mesaj silinsin mi?")) return;
  if (isPending(threadId)) return void dropMessageState(threadId, messageId);
  dropMessageState(threadId, messageId);
  syncThreadPreview(threadId, { unread_count: 0 });
  await scroll();
  localDeletes.add(messageId);
  try {
    await $fetch(`/api/chat/threads/${threadId}/messages/${messageId}`, { method: "DELETE" });
  } catch (error) {
    localDeletes.delete(messageId);
    throw error;
  }
  setTimeout(() => localDeletes.delete(messageId), 5000);
};

const read = (threadId = activeId.value) => {
  if (isPending(threadId)) return;
  const last = messages.value.at(-1);
  if (!threadId || !last || last.author_id === meId.value) return;
  const key = `${threadId}:${last.id}`;
  if (lastReadKey === key) return;
  clearTimeout(readTimer || undefined);
  readTimer = setTimeout(async () => {
    const currentLast = messages.value.at(-1);
    if (activeId.value !== threadId || !currentLast || currentLast.author_id === meId.value || `${threadId}:${currentLast.id}` !== key) return;
    lastReadKey = key;
    await $fetch(`/api/chat/threads/${threadId}/read`, { method: "POST" }).catch(() => lastReadKey === key && (lastReadKey = ""));
  }, 400);
};

watch(meId, () => void load(), { immediate: true });

watch(input, (value) => {
  if (!activeId.value) return;
  if (!value.trim()) return stopTyping();
  if (!typingSent) sendTyping(true);
  if (typingTimer) clearTimeout(typingTimer);
  typingTimer = setTimeout(stopTyping, 1200);
});

watch(activeId, (_value, prev) => {
  stopTyping(prev);
  files.value = [];
});

watch(
  [() => me.value?.org_id ?? "", meId],
  ([value, uid], _prev, onCleanup) => {
    if (!value || !uid) return;

    const current = supabase
      .channel(`chat:${value}`)
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload.userId === uid || !payload.threadId) return;
        if (!payload.value) return clearTyping(payload.threadId);
        typingByThread.value = { ...typingByThread.value, [payload.threadId]: payload.userId };
        const timer = typingSeenTimers.get(payload.threadId);
        if (timer) clearTimeout(timer);
        typingSeenTimers.set(
          payload.threadId,
          setTimeout(() => clearTyping(payload.threadId), 1200),
        );
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_threads" }, ({ old }) => {
        const id = String(old.id || "");
        if (!id || !hasThread(id)) return;
        void dropThread(id);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_threads", filter: `org_id=eq.${value}` }, ({ new: thread }) => {
        const id = String(thread.id || "");
        if (!id || !hasThread(id)) return;
        const title = `${thread.title ?? ""}`.trim();
        patchThread(id, {
          title: title || null,
          icon_path: typeof thread.icon_path === "string" ? thread.icon_path || null : null,
          last_message_at: typeof thread.last_message_at === "string" ? thread.last_message_at : null,
          ...(title ? { display_title: title } : {}),
        });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_messages", filter: `org_id=eq.${value}` }, ({ new: message }) => {
        const threadId = String(message.thread_id || "");
        const messageId = String(message.id || "");
        if (!threadId || !messageId || !threadMessages.value[threadId]) return;
        const idx = threadMessages.value[threadId].findIndex((m) => m.id === messageId);
        if (idx === -1) return;
        threadMessages.value[threadId][idx] = { ...threadMessages.value[threadId][idx]!, read_by: message.read_by ?? [] };
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_participants", filter: `org_id=eq.${value}` }, ({ new: part }) => {
        const threadId = String(part.thread_id || "");
        if (!threadId) return;
        if (String(part.user_id || "") !== uid && hasThread(threadId)) refreshThreads();
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_participants", filter: `org_id=eq.${value}` }, ({ old }) => {
        const threadId = String(old.thread_id || "");
        if (!threadId) return;
        if (String(old.user_id || "") === uid || hasThread(threadId)) refreshThreads();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `org_id=eq.${value}` }, async ({ new: message }) => {
        const next = message as (ChatMessage & { thread_id?: string }) | null;
        if (!next?.id || !next.thread_id) return;
        if (next.author_id !== uid) clearTyping(next.thread_id);
        const existingMessage = threadMessages.value[next.thread_id]?.some((item) => item.id === next.id);
        const isActiveInsert = activeId.value === next.thread_id && !existingMessage;
        const known = hasThread(next.thread_id);
        if (threadMessages.value[next.thread_id] && !existingMessage) pushMessage(next.thread_id, { ...next, attachments: [] });
        if (isActiveInsert) {
          if (next.author_id !== uid) read(next.thread_id);
          syncThreadPreview(next.thread_id, { unread_count: 0 });
          await scroll();
        }
        if (known) {
          const unread = next.author_id === uid ? 0 : (threads.value.find((thread) => thread.id === next.thread_id)?.unread_count ?? 0) + 1;
          if (threadMessages.value[next.thread_id]) syncThreadPreview(next.thread_id, { unread_count: activeId.value === next.thread_id ? 0 : unread });
          else patchThread(next.thread_id, { last_message_body: previewOf(next), last_message_at: next.created_at, unread_count: activeId.value === next.thread_id ? 0 : unread });
          return;
        }
        refreshThreads();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_message_attachments", filter: `org_id=eq.${value}` }, async ({ new: attachment }) => {
        const threadId = String(attachment.thread_id || "");
        if (!threadId) return;
        if (String(attachment.uploader_id || "") === uid) return;
        if (threadMessages.value[threadId] || activeId.value === threadId) {
          await loadMessages(threadId, true);
          syncThreadPreview(threadId, activeId.value === threadId ? { unread_count: 0 } : {});
          if (activeId.value === threadId) await scroll();
        }
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_messages", filter: `org_id=eq.${value}` }, ({ old }) => {
        const id = String(old.id || "");
        if (id && localDeletes.delete(id)) return;
        const threadId = String(old.thread_id || "");
        const resolved = id ? findThreadIdByMessage(id, threadId) : threadId;
        if (id && resolved) dropMessageState(resolved, id);
        if (resolved) syncThreadPreview(resolved, resolved === activeId.value ? { unread_count: 0 } : {});
        refreshThreads();
      })
      .subscribe();

    channel = current;

    onCleanup(() => {
      if (readTimer) clearTimeout(readTimer);
      stopTyping();
      clearTyping();
      channel = null;
      void supabase.removeChannel(current);
    });
  },
  { immediate: true },
);
</script>

<template>
  <div class="flex h-full w-full">
    <MessagesThreads
      :threads="sortedThreads"
      :active-id="activeId"
      :group-icon-src="groupIconSrc"
      :title="title"
      :is-group-thread="isGroupThread"
      :avatar-path="avatarPath"
      :avatar-bucket="avatarBucket"
      :typing-text="typingText"
      @create="createOpen = true"
      @open="open($event, true)" />

    <MessagesChat
      ref="detailEl"
      v-model="input"
      v-model:files="files"
      :thread="activeThread"
      :pending="isPending()"
      :thread-title="title(activeThread)"
      :typing-text="typingText(activeThread)"
      :avatar-src="groupIconSrc(activeThread)"
      :avatar-path="avatarPath(activeThread)"
      :avatar-bucket="avatarBucket(activeThread)"
      :messages="messages"
      :me-id="meId"
      :is-group-thread="isGroupThread"
      :author="author"
      :name="name"
      @settings="settingsOpen = true"
      @remove="remove"
      @remove-message="removeMessage"
      @submit="send" />

    <MessagesCreate v-model="createOpen" @open="open($event, true)" />

    <MessagesSettings v-model="settingsOpen" />
  </div>
</template>
