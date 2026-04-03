<script setup lang="ts">
useSeoMeta({ title: "Mesajlar" });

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
} = useMessages();
const { uploadChatThreadIcon } = useFileStorage();
const supabase = useSupabaseClient();
const createOpen = ref(false);
const settingsOpen = ref(false);
const input = ref("");
const typingByThread = ref<Record<string, string>>({});
const messagesEl = ref<{ scrollToBottom: () => Promise<void> } | null>(null);
const composerEl = ref<{ focus: () => Promise<void> } | null>(null);
const orgId = computed(() => me.value?.org_id ?? "");
const typingText = (thread?: ChatThread | null, inList = false) => {
  const userId = thread && (!inList || thread.id !== activeId.value) ? typingByThread.value[thread.id] : "";
  return !userId ? "" : isGroupThread(thread) ? `${userNames.value.get(userId) ?? "İsimsiz"} yaziyor...` : "yaziyor...";
};

let channel: ReturnType<typeof supabase.channel> | null = null;
let typingTimer: ReturnType<typeof setTimeout> | null = null;
let readTimer: ReturnType<typeof setTimeout> | null = null;
const typingSeenTimers = new Map<string, ReturnType<typeof setTimeout>>();
let lastReadKey = "";
let typingSent = false;
const hasThread = (id: string) => threads.value.some((thread) => thread.id === id);
const optimisticId = () => `optimistic:${crypto.randomUUID()}`;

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

const scroll = async () => await messagesEl.value?.scrollToBottom();
const focusInput = async () => await composerEl.value?.focus();

const refreshThreadLast = (threadId: string) => {
  const last = (threadMessages.value[threadId] ?? []).at(-1);
  patchThread(threadId, { last_message_body: last?.body || "", last_message_at: last?.created_at || null });
};

const dropThread = async (id: string) => {
  const nextId = removeThreadState(id);
  if (nextId) await open(nextId);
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
  patchThread(id, { unread_count: 0 });
  const sync = async () => {
    const items = await $fetch<ChatMessage[]>(`/api/chat/threads/${id}/messages`).catch(() => []);
    if (activeId.value !== id) return;
    setMessages(id, items);
    await scroll();
    read(id);
    if (focus) await focusInput();
  };
  if (threadMessages.value[id]) {
    await scroll();
    read(id);
    if (focus) await focusInput();
    void sync();
    return;
  }
  await sync();
};

const load = async () => {
  if (!meId.value) return;
  threads.value = await $fetch<ChatThread[]>("/api/chat/threads").catch(() => []);
  if (activeId.value && !isPending() && !threads.value.some((thread) => thread.id === activeId.value))
    activeId.value = pending.value ? pendingId : sortedThreads.value[0]?.id || "";
  if (activeId.value && !threadMessages.value[activeId.value]) await open(activeId.value);
};

const send = async () => {
  const id = activeId.value;
  const body = input.value.trim();
  if (!id || !body) return;
  const optimistic = { id: optimisticId(), author_id: meId.value, body, created_at: new Date().toISOString() };
  let createdThreadId = "";
  let reused = false;
  input.value = "";
  stopTyping();
  setItems(id, [...itemsOf(id), optimistic]);
  if (!isPending(id)) patchThread(id, { unread_count: 0, last_message_body: body, last_message_at: optimistic.created_at });
  await scroll();
  try {
    if (isPending(id) && pending.value) {
      const draft = pending.value;
      const iconPath = isGroupThread(activeThread.value) && draft.iconFile && orgId.value ? await uploadChatThreadIcon(orgId.value, draft.iconFile) : null;
      const thread = await $fetch<{ id: string; reused?: boolean }>("/api/chat/threads", {
        method: "POST",
        body: { participantIds: draft.participant_user_ids, title: draft.title, iconPath },
      });
      createdThreadId = thread.id;
      reused = !!thread.reused;
      const message = await $fetch<ChatMessage>(`/api/chat/threads/${thread.id}/messages`, { method: "POST", body: { body } });
      const cached = threadMessages.value[thread.id] ?? [];
      setMessages(thread.id, [...cached, ...draft.messages.filter((item) => !cached.some((cachedItem) => cachedItem.id === item.id))]);
      if (!hasThread(thread.id)) {
        threads.value = [{ ...draft, id: thread.id, icon_path: iconPath, last_message_at: message.created_at, last_message_body: message.body }, ...threads.value];
      } else patchThread(thread.id, { unread_count: 0, last_message_body: message.body, last_message_at: message.created_at, ...(iconPath ? { icon_path: iconPath } : {}) });
      clearPending();
      activeId.value = thread.id;
      mergeMessage(thread.id, message);
      await scroll();
      void open(thread.id);
      return;
    }

    const message = await $fetch<ChatMessage>(`/api/chat/threads/${id}/messages`, { method: "POST", body: { body } });
    mergeMessage(id, message);
    patchThread(id, { unread_count: 0, last_message_body: message.body, last_message_at: message.created_at });
  } catch {
    input.value = body;
    if (createdThreadId && !reused) await $fetch(`/api/chat/threads/${createdThreadId}`, { method: "DELETE" }).catch(() => {});
    await dropMessage(optimistic.id, id);
    if (!isPending(id)) refreshThreadLast(id);
  }
};

const removeMessage = async (messageId: string) => {
  const threadId = activeId.value;
  if (!threadId || !confirm("Bu mesaj silinsin mi?")) return;
  if (isPending(threadId)) return void (messages.value = messages.value.filter((message) => message.id !== messageId));
  await $fetch(`/api/chat/threads/${threadId}/messages/${messageId}`, { method: "DELETE" });
  messages.value = messages.value.filter((message) => message.id !== messageId);
  const last = messages.value.at(-1);
  patchThread(threadId, { last_message_body: last?.body || "", last_message_at: last?.created_at || null });
};

const dropMessage = async (messageId: string, threadId = activeId.value) => {
  const items = itemsOf(threadId);
  if (!items?.some((message) => message.id === messageId)) return;
  setItems(
    threadId,
    items.filter((message) => message.id !== messageId),
  );
  if (isPending(threadId)) return;
  const last = (threadMessages.value[threadId] ?? []).at(-1);
  patchThread(threadId, { last_message_body: last?.body || "", last_message_at: last?.created_at || null });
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

watch(meId, load, { immediate: true });

watch(input, (value) => {
  if (!activeId.value) return;
  if (!value.trim()) return stopTyping();
  if (!typingSent) sendTyping(true);
  if (typingTimer) clearTimeout(typingTimer);
  typingTimer = setTimeout(stopTyping, 1200);
});

watch(activeId, (_value, prev) => {
  stopTyping(prev);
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
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_threads" }, ({ new: thread }) => {
        const id = String(thread.id || "");
        if (!id || !hasThread(id)) return;
        const title = typeof thread.title === "string" ? thread.title.trim() : "";
        patchThread(id, {
          title: title || null,
          icon_path: typeof thread.icon_path === "string" ? thread.icon_path || null : null,
          ...(title ? { display_title: title } : {}),
        });
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_participants" }, ({ new: part }) => {
        const threadId = String(part.thread_id || "");
        const userId = String(part.user_id || "");
        if (!threadId) return;
        if (userId === uid || !hasThread(threadId)) return void load();
        updateParticipants(threadId, (ids) => (ids.includes(userId) ? ids : [...ids, userId]));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_participants" }, ({ old }) => {
        const threadId = String(old.thread_id || "");
        const userId = String(old.user_id || "");
        if (!threadId) return;
        if (userId === uid) return void dropThread(threadId);
        updateParticipants(threadId, (ids) => ids.filter((id) => id !== userId));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `org_id=eq.${value}` }, async ({ new: message }) => {
        const next = message as (ChatMessage & { thread_id?: string }) | null;
        if (!next?.id || !next.thread_id) return;
        if (next.author_id !== uid) clearTyping(next.thread_id);

        if (activeId.value === next.thread_id && !messages.value.some((item) => item.id === next.id)) {
          mergeMessage(next.thread_id, next);
          if (next.author_id !== uid) read(next.thread_id);
          patchThread(next.thread_id, { unread_count: 0, last_message_body: next.body, last_message_at: next.created_at });
          await scroll();
          return;
        }

        if (hasThread(next.thread_id)) {
          const unread = next.author_id === uid ? 0 : (threads.value.find((item) => item.id === next.thread_id)?.unread_count ?? 0) + 1;
          if (threadMessages.value[next.thread_id]) mergeMessage(next.thread_id, next);
          patchThread(next.thread_id, { unread_count: unread, last_message_body: next.body, last_message_at: next.created_at });
          return;
        }

        await load();
      })
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "chat_messages", filter: `org_id=eq.${value}` },
        ({ old }) => old.id && void dropMessage(String(old.id), messageThreadId(String(old.id), String(old.thread_id || ""))),
      )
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
  <section class="flex h-full min-h-0">
    <MessagesSidebar
      :threads="sortedThreads"
      :active-id="activeId"
      :pending-id="pendingId"
      :pending-icon-src="pending?.icon_src || null"
      :title="title"
      :is-group-thread="isGroupThread"
      :avatar-path="avatarPath"
      :avatar-bucket="avatarBucket"
      :typing-text="typingText"
      @create="pending ? (activeId = pendingId) : (createOpen = true)"
      @open="open($event, true)" />

    <main class="flex min-w-0 flex-1 flex-col bg-white">
      <div v-if="!activeThread" class="m-auto text-sm text-black/40">Bir sohbet seç.</div>

      <template v-else>
        <MessagesHeader
          :pending="isPending()"
          :group-thread="isGroupThread(activeThread)"
          :thread-title="title(activeThread)"
          :typing-text="typingText(activeThread)"
          :pending-icon-src="pending?.icon_src || null"
          :avatar-path="avatarPath(activeThread)"
          :avatar-bucket="avatarBucket(activeThread)"
          @settings="settingsOpen = true"
          @remove="remove" />

        <MessagesList
          ref="messagesEl"
          :messages="messages"
          :me-id="meId"
          :active-thread="activeThread"
          :is-group-thread="isGroupThread"
          :author="author"
          :name="name"
          @remove="removeMessage" />

        <MessagesComposer ref="composerEl" v-model="input" @submit="send" />
      </template>
    </main>

    <MessagesCreateDialog v-model="createOpen" @open="open($event, true)" />

    <MessagesSettingsDialog v-model="settingsOpen" @open="open($event)" />
  </section>
</template>
