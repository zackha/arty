<script setup lang="ts">
useAppTitle("Mesajlar");

const { me } = useWorkspace();
const { removeFromBucket, uploadChatThreadIcon, prepareChatAttachmentUploads, uploadPreparedChatAttachments } = useFileStorage();
const {
  threads,
  activeId,
  pending,
  pendingOptimisticIds,
  meId,
  usersById,
  activeThread,
  sortedThreads,
  isPending,
  isGroup,
  userName,
  messagePreview,
  pendingAsThread,
  messagesOf,
  setMessages,
  pushMessage,
  dropMessage,
  patchMessage,
  syncPreview,
  hasThread,
  removeThread,
  clearPending,
  loadThreads,
  loadMessages,
} = useMessages();
const { typingByThread, sendTyping: rtSendTyping, markRead } = useChatRealtime();
const { confirm } = useConfirm();

const settingsOpen = ref(false);
const input = ref("");
const files = ref<File[]>([]);
// The message being answered ("" for none)
const replyToId = ref("");

const orgId = computed(() => me.value?.org_id ?? "");

// ── Typing (outgoing) ─────────────────────────────────────────────────────
let typingTimer: ReturnType<typeof setTimeout> | null = null;
let typingSent = false;

const typingText = (thread?: ChatThread | null, inList = false): string => {
  const users = thread && (!inList || thread.id !== activeId.value) ? typingByThread.value[thread.id] : null;
  const userIds = users ? Object.keys(users) : [];
  if (!userIds.length) return "";
  if (!isGroup(thread)) return "yazıyor...";
  return `${userName(usersById.value.get(userIds[0]!))} yazıyor...`;
};

const sendTyping = (value: boolean, threadId = activeId.value) => {
  if (!threadId || !meId.value || isPending(threadId)) return;
  typingSent = value;
  rtSendTyping(threadId, meId.value, value);
};

const stopTyping = (threadId = activeId.value) => {
  if (typingTimer) {
    clearTimeout(typingTimer);
    typingTimer = null;
  }
  if (!typingSent) return;
  sendTyping(false, threadId);
};

watch(input, (value) => {
  if (!activeId.value) return;
  if (!value.trim()) return stopTyping();
  if (!typingSent) sendTyping(true);
  if (typingTimer) clearTimeout(typingTimer);
  typingTimer = setTimeout(() => {
    typingTimer = null;
    stopTyping();
  }, 1200);
});

// Per-thread draft cache: switching threads should not discard typed text/attachments, nor what was being answered
const drafts = new Map<string, { input: string; files: File[]; replyToId: string }>();
// The id a draft thread got when its first message saved it. That is no change of thread: what was written meanwhile stays.
let savedAs = "";

watch(activeId, (next, prev) => {
  stopTyping(prev);
  if (prev === PENDING_ID && next === savedAs) return;
  if (prev) {
    if (input.value || files.value.length || replyToId.value) drafts.set(prev, { input: input.value, files: [...files.value], replyToId: replyToId.value });
    else drafts.delete(prev);
  }
  const restored = next ? drafts.get(next) : undefined;
  input.value = restored?.input ?? "";
  files.value = restored?.files ?? [];
  replyToId.value = restored?.replyToId ?? "";
});

// ── Open thread ───────────────────────────────────────────────────────────
const openThread = async (id: string) => {
  if (!id) return;
  stopTyping();
  activeId.value = id;
  if (isPending(id)) return;
  await loadMessages(id);
  if (activeId.value !== id) return;
  syncPreview(id, { unread_count: 0 });
  markRead(id, meId.value);
};

// A chat one picks (in the list, from a new chat, from a person's card) opens ready to type in, as WhatsApp's does.
// One opened on load or after a delete leaves the focus where it is.
const chat = useTemplateRef("chat");

const pickThread = (id: string) => {
  void openThread(id);
  nextTick(() => chat.value?.focusComposer());
};

// ── Initial load ──────────────────────────────────────────────────────────
watch(
  meId,
  async (uid) => {
    if (!uid) return;
    await loadThreads();
    if (activeId.value && !isPending() && !threads.value.some((t) => t.id === activeId.value)) activeId.value = pending.value ? PENDING_ID : (sortedThreads.value[0]?.id ?? "");
    const id = activeId.value;
    if (id && !isPending(id)) await openThread(id);
  },
  { immediate: true },
);

// ── Open DM cross-pane ────────────────────────────────────────────────────
const openDmRequest = useState<string>("chat:open-dm", () => "");
watch(openDmRequest, (id) => {
  if (!id) return;
  openDmRequest.value = "";
  pickThread(id);
});

// ── Send message ──────────────────────────────────────────────────────────
let pendingThreadPromise: Promise<{ id: string; iconPath: string | null }> | null = null;

const ensurePendingThread = async (draft: PendingMessageThread) => {
  pendingThreadPromise ??= (async () => {
    const res = await $fetch<{ id: string }>("/api/chat/threads", {
      method: "POST",
      body: { participantIds: draft.participant_user_ids, title: draft.title },
    });
    const iconPath = isGroup(activeThread.value) && draft.iconFile && orgId.value ? await uploadChatThreadIcon(orgId.value, draft.iconFile, res.id) : null;
    if (iconPath) await $fetch(`/api/chat/threads/${res.id}`, { method: "PATCH", body: { iconPath } });
    return { id: res.id, iconPath };
  })();
  try {
    return await pendingThreadPromise;
  } finally {
    pendingThreadPromise = null;
  }
};

const sendMessage = async () => {
  const id = activeId.value;
  const body = input.value.trim();
  const picked = [...files.value];
  if (!id || (!body && !picked.length)) return;
  // A message deleted while its answer was being written is no longer there to answer
  const replyTo = messagesOf(id).find((m) => m.id === replyToId.value && !m.deleted_at)?.id;

  const msgId = crypto.randomUUID();
  const localAttachments = picked.map((f) => ({
    id: `local-${crypto.randomUUID()}`,
    path: "",
    name: f.name,
    size: f.size,
    mime: f.type || undefined,
    url: f.type.startsWith("image/") ? URL.createObjectURL(f) : "",
  }));
  const optimistic: ChatMessage = {
    id: msgId,
    author_id: meId.value,
    body,
    attachments: localAttachments,
    created_at: new Date().toISOString(),
    reply_to_id: replyTo,
    read_by: [],
    reactions: [],
  };
  const revokeLocal = () => localAttachments.forEach((a) => a.url && URL.revokeObjectURL(a.url));

  input.value = "";
  files.value = [];
  replyToId.value = "";
  stopTyping();
  setMessages(id, [...messagesOf(id), optimistic]);
  if (!isPending(id)) syncPreview(id, { unread_count: 0 });
  pendingOptimisticIds.value.add(msgId);

  let uploaded: AttachmentUpload[] = [];
  try {
    const draft = isPending(id) ? pending.value : null;
    const resolved = draft ? await ensurePendingThread(draft) : null;
    const threadId = resolved?.id ?? id;

    if (picked.length) {
      if (!orgId.value) throw new Error("org missing");
      uploaded = await uploadPreparedChatAttachments(prepareChatAttachmentUploads(orgId.value, threadId, msgId, picked));
    }

    const msg = await $fetch<ChatMessage>(`/api/chat/threads/${threadId}/messages`, {
      method: "POST",
      body: { id: msgId, body, attachments: uploaded, replyToId: replyTo },
    });

    if (draft && resolved) {
      if (!hasThread(threadId))
        threads.value = [
          { ...pendingAsThread(draft), id: threadId, icon_path: resolved.iconPath, last_message_at: msg.created_at, last_message_body: messagePreview(msg), unread_count: 0 },
          ...threads.value,
        ];
      setMessages(threadId, [msg]);
      syncPreview(threadId, { unread_count: 0 });
      if (pending.value === draft) {
        clearPending();
        savedAs = threadId;
        activeId.value = threadId;
      }
      revokeLocal();
      return;
    }

    pushMessage(id, msg);
    syncPreview(id, { unread_count: 0 });
    revokeLocal();
  } catch {
    if (uploaded.length)
      await removeFromBucket(
        "chat-attachments",
        uploaded.map((a) => a.path),
      ).catch(() => {});
    input.value = body;
    files.value = picked;
    replyToId.value = replyTo ?? "";
    revokeLocal();
    dropMessage(id, optimistic.id);
    if (!isPending(id)) syncPreview(id, { unread_count: 0 });
  } finally {
    pendingOptimisticIds.value.delete(msgId);
  }
};

// ── Delete thread ─────────────────────────────────────────────────────────
const deleteThread = async () => {
  const id = activeId.value;
  if (!id) return;
  if (!(await confirm({ title: "Bu sohbet silinsin mi?", confirmText: "Sil", tone: "danger" }))) return;
  if (isPending(id)) {
    clearPending();
    const next = sortedThreads.value[0]?.id ?? "";
    if (next) await openThread(next);
    return;
  }
  try {
    await $fetch(`/api/chat/threads/${id}`, { method: "DELETE" });
    drafts.delete(id);
    removeThread(id);
    if (activeId.value) await openThread(activeId.value);
  } catch {
    /* server rejected — thread remains */
  }
};

// ── Delete message ────────────────────────────────────────────────────────
// A deleted message stays where it was, emptied; it comes back as it was if the server refuses.
const deleteMessage = async (messageId: string) => {
  const threadId = activeId.value;
  if (!threadId) return;
  if (!(await confirm({ title: "Bu mesaj silinsin mi?", confirmText: "Sil", tone: "danger" }))) return;
  const saved = messagesOf(threadId).find((m) => m.id === messageId);
  if (!saved) return;
  patchMessage(threadId, messageId, { body: "", attachments: [], reactions: [], reply_to_id: null, edited_at: null, deleted_at: new Date().toISOString() });
  syncPreview(threadId, { unread_count: 0 });
  try {
    await $fetch(`/api/chat/threads/${threadId}/messages/${messageId}`, { method: "DELETE" });
  } catch {
    patchMessage(threadId, messageId, saved);
    syncPreview(threadId, { unread_count: 0 });
  }
};

onBeforeUnmount(() => stopTyping());
</script>

<template>
  <div class="flex h-full w-full">
    <MessagesThreads :typing-text="typingText" @open="pickThread" />

    <MessagesChat
      ref="chat"
      v-model="input"
      v-model:files="files"
      v-model:reply-to-id="replyToId"
      :typing-text="typingText(activeThread)"
      @settings="settingsOpen = true"
      @remove="deleteThread"
      @remove-message="deleteMessage"
      @submit="sendMessage" />

    <MessagesSettings v-model="settingsOpen" />
  </div>
</template>
