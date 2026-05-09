<script setup lang="ts">
useAppTitle("Mesajlar");

const { me } = useWorkspace();
const { removeFromBucket, uploadChatThreadIcon, prepareChatAttachmentUploads, uploadPreparedChatAttachments } = useFileStorage();
const supabase = useSupabaseClient();
const {
  threads,
  messageMap,
  activeId,
  pending,
  meId,
  usersById,
  activeThread,
  activeMessages,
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
  patchThread,
  syncPreview,
  hasThread,
  removeThread,
  clearPending,
  loadThreads,
  loadMessages,
} = useMessages();

const createOpen = ref(false);
const settingsOpen = ref(false);
const input = ref("");
const files = ref<File[]>([]);
const typingByThread = ref<Record<string, string>>({});
const detailEl = ref<{ scrollToBottom: () => void } | null>(null);

const orgId = computed(() => me.value?.org_id ?? "");

// ── Typing ────────────────────────────────────────────────────────────────
let channel: ReturnType<typeof supabase.channel> | null = null;
let typingTimer: ReturnType<typeof setTimeout> | null = null;
let typingSent = false;

const typingText = (thread?: ChatThread | null, inList = false): string => {
  const userId = thread && (!inList || thread.id !== activeId.value) ? typingByThread.value[thread.id] : "";
  if (!userId) return "";
  return isGroup(thread) ? `${userName(usersById.value.get(userId))} yazıyor...` : "yazıyor...";
};

const clearTypingFor = (threadId: string) => {
  const next = { ...typingByThread.value };
  delete next[threadId];
  typingByThread.value = next;
};

const sendTyping = (value: boolean, threadId = activeId.value) => {
  if (!channel || !threadId || !meId.value || isPending(threadId)) return;
  typingSent = value;
  void channel.send({ type: "broadcast", event: "typing", payload: { threadId, userId: meId.value, value } });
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

// Per-thread draft cache: switching threads should not discard typed text/attachments
const drafts = new Map<string, { input: string; files: File[] }>();

watch(activeId, (next, prev) => {
  stopTyping(prev);
  if (prev) {
    if (input.value || files.value.length) drafts.set(prev, { input: input.value, files: [...files.value] });
    else drafts.delete(prev);
  }
  const restored = next ? drafts.get(next) : undefined;
  input.value = restored?.input ?? "";
  files.value = restored?.files ?? [];
});

// ── Read receipt ──────────────────────────────────────────────────────────
let readTimer: ReturnType<typeof setTimeout> | null = null;
let lastReadKey = "";

const markRead = (threadId = activeId.value) => {
  if (!threadId || isPending(threadId)) return;
  const last = activeMessages.value.at(-1);
  if (!last || last.author_id === meId.value) return;
  const key = `${threadId}:${last.id}`;
  if (lastReadKey === key) return;
  if (readTimer) clearTimeout(readTimer);
  readTimer = setTimeout(async () => {
    readTimer = null;
    const curr = activeMessages.value.at(-1);
    if (activeId.value !== threadId || !curr || curr.author_id === meId.value || `${threadId}:${curr.id}` !== key) return;
    lastReadKey = key;
    await $fetch(`/api/chat/threads/${threadId}/read`, { method: "POST" }).catch(() => {
      if (lastReadKey === key) lastReadKey = "";
    });
  }, 400);
};

// ── Open thread ───────────────────────────────────────────────────────────
const openThread = async (id: string) => {
  if (!id) return;
  stopTyping();
  activeId.value = id;
  if (isPending(id)) return;
  await loadMessages(id);
  if (activeId.value !== id) return;
  syncPreview(id, { unread_count: 0 });
  detailEl.value?.scrollToBottom();
  markRead(id);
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
watch(openDmRequest, async (id) => {
  if (!id) return;
  openDmRequest.value = "";
  await openThread(id);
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
    id: `optimistic:${msgId}`,
    author_id: meId.value,
    body,
    attachments: localAttachments,
    created_at: new Date().toISOString(),
    read_by: [],
  };
  const revokeLocal = () => localAttachments.forEach((a) => a.url && URL.revokeObjectURL(a.url));

  input.value = "";
  files.value = [];
  stopTyping();
  setMessages(id, [...messagesOf(id), optimistic]);
  if (!isPending(id)) syncPreview(id, { unread_count: 0 });
  detailEl.value?.scrollToBottom();

  let uploaded: ChatAttachmentUpload[] = [];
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
      body: { id: msgId, body, attachments: uploaded },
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
        activeId.value = threadId;
      }
      revokeLocal();
      detailEl.value?.scrollToBottom();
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
    revokeLocal();
    dropMessage(id, optimistic.id);
    if (!isPending(id)) syncPreview(id, { unread_count: 0 });
  }
};

// ── Delete thread ─────────────────────────────────────────────────────────
const deleteThread = async () => {
  const id = activeId.value;
  if (!id || !confirm("Bu sohbet silinsin mi?")) return;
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
const localDeletes = new Set<string>();

const deleteMessage = async (messageId: string) => {
  const threadId = activeId.value;
  if (!threadId || !confirm("Bu mesaj silinsin mi?")) return;
  if (isPending(threadId)) return void dropMessage(threadId, messageId);
  const saved = messagesOf(threadId).find((m) => m.id === messageId);
  dropMessage(threadId, messageId);
  syncPreview(threadId, { unread_count: 0 });
  localDeletes.add(messageId);
  try {
    await $fetch(`/api/chat/threads/${threadId}/messages/${messageId}`, { method: "DELETE" });
  } catch {
    localDeletes.delete(messageId);
    if (saved) {
      setMessages(
        threadId,
        [...messagesOf(threadId), saved].sort((a, b) => a.created_at.localeCompare(b.created_at)),
      );
      syncPreview(threadId, { unread_count: 0 });
    }
  }
  setTimeout(() => localDeletes.delete(messageId), 5000);
};

// ── Realtime ──────────────────────────────────────────────────────────────
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
let reconcileTimer: ReturnType<typeof setTimeout> | null = null;

const reconcileChat = async () => {
  await loadThreads(true);

  const id = activeId.value;
  if (!id || isPending(id) || messagesOf(id).some((m) => m.id.startsWith("optimistic:"))) return;

  await loadMessages(id);
  if (activeId.value !== id) return;

  syncPreview(id, { unread_count: 0 });
  detailEl.value?.scrollToBottom();
  markRead(id);
};

const scheduleReconcile = (delay = 250) => {
  if (reconcileTimer) clearTimeout(reconcileTimer);
  reconcileTimer = setTimeout(() => {
    reconcileTimer = null;
    void reconcileChat().catch(() => {});
  }, delay);
};

const scheduleRefresh = () => {
  if (refreshTimer) return;
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    void loadThreads(true);
  }, 16);
};

watch(
  [orgId, meId],
  ([org, uid], _prev, onCleanup) => {
    if (!org || !uid) return;

    const typingTimers = new Map<string, ReturnType<typeof setTimeout>>();
    const clearTypingTimer = (threadId: string) => {
      clearTimeout(typingTimers.get(threadId));
      typingTimers.delete(threadId);
      clearTypingFor(threadId);
    };

    const ch = supabase
      .channel(`chat:${org}`)
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload.userId === uid || !payload.threadId) return;
        if (!payload.value) return clearTypingTimer(payload.threadId);
        typingByThread.value = { ...typingByThread.value, [payload.threadId]: payload.userId };
        clearTimeout(typingTimers.get(payload.threadId));
        typingTimers.set(
          payload.threadId,
          setTimeout(() => clearTypingTimer(payload.threadId), 1200),
        );
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_threads" }, ({ old }) => {
        const id = String(old.id ?? "");
        if (id && hasThread(id)) {
          drafts.delete(id);
          removeThread(id);
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_threads", filter: `org_id=eq.${org}` }, ({ new: t }) => {
        const id = String(t.id ?? "");
        if (!id || !hasThread(id)) return;
        const title = `${t.title ?? ""}`.trim();
        patchThread(id, { title: title || null, icon_path: typeof t.icon_path === "string" ? t.icon_path || null : null, ...(title ? { display_title: title } : {}) });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_messages", filter: `org_id=eq.${org}` }, ({ new: m }) => {
        const threadId = String(m.thread_id ?? "");
        const msgId = String(m.id ?? "");
        if (!threadId || !msgId || !messageMap.value[threadId]) return;
        const idx = messageMap.value[threadId].findIndex((x) => x.id === msgId);
        if (idx === -1) return;
        const patch: Partial<ChatMessage> = { read_by: m.read_by ?? [] };
        if (m.body !== undefined) patch.body = m.body;
        if (m.edited_at !== undefined) patch.edited_at = m.edited_at ?? undefined;
        messageMap.value[threadId][idx] = { ...messageMap.value[threadId][idx]!, ...patch };
        if (m.body !== undefined) syncPreview(threadId);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_participants", filter: `org_id=eq.${org}` }, ({ new: p }) => {
        const threadId = String(p.thread_id ?? "");
        if (threadId && (String(p.user_id ?? "") !== uid || hasThread(threadId))) scheduleRefresh();
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_participants", filter: `org_id=eq.${org}` }, ({ old: p }) => {
        const threadId = String(p.thread_id ?? "");
        if (threadId && (String(p.user_id ?? "") === uid || hasThread(threadId))) scheduleRefresh();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `org_id=eq.${org}` }, async ({ new: m }) => {
        const next = m as (ChatMessage & { thread_id?: string }) | null;
        if (!next?.id || !next.thread_id) return;
        if (next.author_id !== uid) clearTypingFor(next.thread_id);
        const exists = messageMap.value[next.thread_id]?.some((x) => x.id === next.id);
        const isActive = activeId.value === next.thread_id && !exists;
        const known = hasThread(next.thread_id);
        if (messageMap.value[next.thread_id] && !exists) pushMessage(next.thread_id, { ...next, attachments: [] });
        if (isActive) {
          if (next.author_id !== uid) markRead(next.thread_id);
          syncPreview(next.thread_id, { unread_count: 0 });
          detailEl.value?.scrollToBottom();
        }
        if (known) {
          const unread = next.author_id === uid ? 0 : (threads.value.find((t) => t.id === next.thread_id)?.unread_count ?? 0) + 1;
          if (messageMap.value[next.thread_id]) syncPreview(next.thread_id, { unread_count: isActive ? 0 : unread });
          else patchThread(next.thread_id, { last_message_body: next.body?.trim() ?? "", last_message_at: next.created_at, unread_count: isActive ? 0 : unread });
        } else {
          scheduleRefresh();
        }
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_message_attachments", filter: `org_id=eq.${org}` }, async ({ new: a }) => {
        const threadId = String(a.thread_id ?? "");
        if (!threadId || String(a.uploader_id ?? "") === uid) return;
        if (messageMap.value[threadId] || activeId.value === threadId) {
          await loadMessages(threadId);
          syncPreview(threadId, activeId.value === threadId ? { unread_count: 0 } : {});
          if (activeId.value === threadId) detailEl.value?.scrollToBottom();
        } else if (hasThread(threadId)) {
          // Thread is known but not loaded — chat_messages INSERT couldn't tell this was an attachment-only
          // message and patched last_message_body to "". Bump it to "Ekli mesaj" now.
          const t = threads.value.find((x) => x.id === threadId);
          if (t && !t.last_message_body) patchThread(threadId, { last_message_body: "Ekli mesaj" });
        }
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_messages", filter: `org_id=eq.${org}` }, ({ old: m }) => {
        const msgId = String(m.id ?? "");
        if (msgId && localDeletes.delete(msgId)) return;
        const threadId = String(m.thread_id ?? "");
        if (msgId && threadId) dropMessage(threadId, msgId);
        if (threadId) syncPreview(threadId, threadId === activeId.value ? { unread_count: 0 } : {});
        scheduleRefresh();
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") scheduleReconcile(0);
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") scheduleReconcile(1000);
      });

    channel = ch;

    const reconcileWhenVisible = () => {
      if (document.visibilityState === "visible") scheduleReconcile();
    };

    if (import.meta.client) {
      window.addEventListener("online", reconcileWhenVisible);
      window.addEventListener("pageshow", reconcileWhenVisible);
      document.addEventListener("visibilitychange", reconcileWhenVisible);
    }

    onCleanup(() => {
      if (readTimer) clearTimeout(readTimer);
      if (refreshTimer) clearTimeout(refreshTimer);
      if (reconcileTimer) clearTimeout(reconcileTimer);
      stopTyping();
      typingByThread.value = {};
      for (const t of typingTimers.values()) clearTimeout(t);
      typingTimers.clear();
      if (import.meta.client) {
        window.removeEventListener("online", reconcileWhenVisible);
        window.removeEventListener("pageshow", reconcileWhenVisible);
        document.removeEventListener("visibilitychange", reconcileWhenVisible);
      }
      channel = null;
      void supabase.removeChannel(ch);
    });
  },
  { immediate: true },
);
</script>

<template>
  <div class="flex h-full w-full">
    <MessagesThreads :typing-text="typingText" @create="createOpen = true" @open="openThread($event)" />

    <MessagesChat
      ref="detailEl"
      v-model="input"
      v-model:files="files"
      :typing-text="typingText(activeThread)"
      @settings="settingsOpen = true"
      @remove="deleteThread"
      @remove-message="deleteMessage"
      @submit="sendMessage" />

    <MessagesCreate v-model="createOpen" @open="openThread($event)" />

    <MessagesSettings v-model="settingsOpen" />
  </div>
</template>
