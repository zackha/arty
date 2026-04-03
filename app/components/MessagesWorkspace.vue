<script setup lang="ts">
useSeoMeta({ title: "Mesajlar" });

const { me, users: workspaceUsers } = useWorkspace();
const { removeFromBucket, uploadChatThreadIcon } = useFileStorage();
const supabase = useSupabaseClient();

const threads = useState<ChatThread[]>("chat:threads", () => []);
const threadMessages = useState<Record<string, ChatMessage[]>>("chat:messages", () => ({}));
const activeId = useState("chat:activeId", () => "");
const createOpen = ref(false);
const settingsOpen = ref(false);
const selectedIds = ref<string[]>([]);
const groupTitle = ref("");
const groupIcon = ref<File | null>(null);
const groupIconRemoved = ref(false);
const settingsTitle = ref("");
const settingsUserId = ref("");
const settingsIcon = ref<File | null>(null);
const settingsIconRemoved = ref(false);
const input = ref("");
const typingByThread = ref<Record<string, string>>({});
const listEl = ref<HTMLElement | null>(null);

const name = (user?: { first_name?: string | null; last_name?: string | null } | null) => `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() || "İsimsiz";
const iconBucket = "chat-thread-icons" as const;
const meId = computed(() => me.value?.auth_user_id ?? "");
const orgId = computed(() => me.value?.org_id ?? "");
const sortedThreads = computed(() =>
  [...threads.value].sort((a, b) => new Date(b.last_message_at || b.created_at).getTime() - new Date(a.last_message_at || a.created_at).getTime()),
);
const users = computed(() => workspaceUsers.value.filter((user) => user.auth_user_id !== meId.value));
const userNames = computed(() => new Map(users.value.map((user) => [user.auth_user_id, name(user)])));
const activeThread = computed(() => threads.value.find((thread) => thread.id === activeId.value) ?? null);
const messages = computed<ChatMessage[]>({
  get: () => threadMessages.value[activeId.value] ?? [],
  set: (value) => activeId.value && (threadMessages.value[activeId.value] = value),
});
const groupUsers = computed(() => users.value.filter((user) => activeThread.value?.participant_user_ids?.includes(user.auth_user_id)));
const availableGroupUsers = computed(() => users.value.filter((user) => !activeThread.value?.participant_user_ids?.includes(user.auth_user_id)));
const isGroupThread = (thread?: ChatThread | null) => !!thread?.title?.trim() || (thread?.participant_user_ids?.length ?? 0) > 1;
const canStart = computed(() => selectedIds.value.length === 1 || (selectedIds.value.length > 1 && !!groupTitle.value.trim()));
const title = (thread?: ChatThread | null) => thread?.display_title || "Sohbet";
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
  if (!channel || !threadId || !meId.value) return;
  typingSent = value;
  void channel.send({ type: "broadcast", event: "typing", payload: { threadId, userId: meId.value, value } });
};

const stopTyping = (threadId = activeId.value) => {
  if (typingTimer) clearTimeout(typingTimer);
  if (!typingSent) return;
  sendTyping(false, threadId);
};

const scroll = async () => {
  await nextTick();
  if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight;
};

const patchThread = (id: string, next: Partial<ChatThread>) => {
  const index = threads.value.findIndex((item) => item.id === id);
  if (index > -1) threads.value[index] = { ...threads.value[index]!, ...next };
};

const setMessages = (id: string, value: ChatMessage[]) => (threadMessages.value[id] = value);
const dropMessages = (id: string) => delete threadMessages.value[id];
const messageThreadId = (messageId: string, threadId = "") =>
  threadId || Object.entries(threadMessages.value).find(([, items]) => items.some((item) => item.id === messageId))?.[0] || "";

const updateParticipants = (threadId: string, apply: (ids: string[]) => string[]) => {
  patchThread(threadId, { participant_user_ids: apply(threads.value.find((item) => item.id === threadId)?.participant_user_ids ?? []) });
};

const dropThread = async (id: string) => {
  threads.value = threads.value.filter((thread) => thread.id !== id);
  dropMessages(id);
  if (activeId.value !== id) return;
  activeId.value = sortedThreads.value[0]?.id || "";
  if (activeId.value) await open(activeId.value);
};

const remove = async () => {
  const id = activeId.value;
  if (!id || !confirm("Bu sohbet silinsin mi?")) return;
  await $fetch(`/api/chat/threads/${id}`, { method: "DELETE" });
  await dropThread(id);
};

const saveSettings = async () => {
  const id = activeId.value;
  if (!id || !isGroupThread(activeThread.value)) return;
  const title = settingsTitle.value.trim();
  const prevIcon = activeThread.value?.icon_path || null;
  const iconChanged = !!settingsIcon.value || settingsIconRemoved.value;
  const iconPath = !iconChanged ? prevIcon : settingsIcon.value && orgId.value ? await uploadChatThreadIcon(orgId.value, settingsIcon.value, id) : null;
  const body = { ...(title ? { title } : {}), ...(iconChanged ? { iconPath } : {}) };
  if (!Object.keys(body).length) return;
  await $fetch(`/api/chat/threads/${id}`, { method: "PATCH", body });
  patchThread(id, { ...(title ? { title, display_title: title } : {}), ...(iconChanged ? { icon_path: iconPath } : {}) });
  if (prevIcon && prevIcon !== iconPath) await removeFromBucket(iconBucket, [prevIcon]).catch(() => {});
  settingsIcon.value = null;
  settingsIconRemoved.value = false;
};

const addParticipant = async () => {
  if (!activeId.value || !settingsUserId.value) return;
  const userId = settingsUserId.value;
  await $fetch(`/api/chat/threads/${activeId.value}/participants`, { method: "POST", body: { userId } });
  settingsUserId.value = "";
  updateParticipants(activeId.value, (ids) => (ids.includes(userId) ? ids : [...ids, userId]));
};

const removeParticipant = async (userId: string) => {
  if (!activeId.value) return;
  const threadId = activeId.value;
  await $fetch(`/api/chat/threads/${threadId}/participants/${userId}`, { method: "DELETE" });
  if (userId === meId.value) return void (await dropThread(activeId.value));
  updateParticipants(threadId, (ids) => ids.filter((id) => id !== userId));
};

const open = async (id: string) => {
  if (!id) return;
  stopTyping();
  activeId.value = id;
  patchThread(id, { unread_count: 0 });
  const sync = async () => {
    const items = await $fetch<ChatMessage[]>(`/api/chat/threads/${id}/messages`).catch(() => []);
    if (activeId.value !== id) return;
    setMessages(id, items);
    await scroll();
    read(id);
  };
  if (threadMessages.value[id]) {
    await scroll();
    read(id);
    void sync();
    return;
  }
  await sync();
};

const load = async () => {
  if (!meId.value) return;
  threads.value = await $fetch<ChatThread[]>("/api/chat/threads").catch(() => []);
  if (activeId.value && !threads.value.some((thread) => thread.id === activeId.value)) activeId.value = sortedThreads.value[0]?.id || "";
  if (activeId.value && !threadMessages.value[activeId.value]) await open(activeId.value);
};

const start = async () => {
  if (!canStart.value) return;
  const ids = [...selectedIds.value];
  const isGroup = ids.length > 1;
  const picked = users.value.filter((item) => ids.includes(item.auth_user_id));
  const title = isGroup ? groupTitle.value.trim() : "";
  const iconPath = isGroup && groupIcon.value && orgId.value ? await uploadChatThreadIcon(orgId.value, groupIcon.value) : null;
  const thread = await $fetch<{ id: string; reused?: boolean }>("/api/chat/threads", {
    method: "POST",
    body: { participantIds: ids, title, iconPath },
  });
  createOpen.value = false;
  if (thread.reused) return void (await open(thread.id));
  threads.value = [
    {
      id: thread.id,
      title: title || null,
      icon_path: iconPath,
      display_title: title || picked.map(name).join(", ") || "Sohbet",
      last_message_at: null,
      last_message_body: "",
      participant_user_ids: ids,
      unread_count: 0,
      created_at: new Date().toISOString(),
    },
    ...threads.value,
  ];
  activeId.value = thread.id;
  setMessages(thread.id, []);
};

const send = async () => {
  const body = input.value.trim();
  if (!activeId.value || !body) return;
  const message = await $fetch<ChatMessage>(`/api/chat/threads/${activeId.value}/messages`, { method: "POST", body: { body } });
  input.value = "";
  stopTyping();
  if (!messages.value.some((item) => item.id === message.id)) messages.value.push(message);
  patchThread(activeId.value, { unread_count: 0, last_message_body: message.body, last_message_at: message.created_at });
  await scroll();
};

const removeMessage = async (messageId: string) => {
  const threadId = activeId.value;
  if (!threadId || !confirm("Bu mesaj silinsin mi?")) return;
  await $fetch(`/api/chat/threads/${threadId}/messages/${messageId}`, { method: "DELETE" });
  messages.value = messages.value.filter((message) => message.id !== messageId);
  const last = messages.value.at(-1);
  patchThread(threadId, { last_message_body: last?.body || "", last_message_at: last?.created_at || null });
};

const dropMessage = async (messageId: string, threadId = activeId.value) => {
  const items = threadMessages.value[threadId];
  if (!items?.some((message) => message.id === messageId)) return;
  setMessages(
    threadId,
    items.filter((message) => message.id !== messageId),
  );
  const last = (threadMessages.value[threadId] ?? []).at(-1);
  patchThread(threadId, { last_message_body: last?.body || "", last_message_at: last?.created_at || null });
};

const read = (threadId = activeId.value) => {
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

watch(activeId, () => {
  stopTyping();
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
          messages.value.push(next);
          if (next.author_id !== uid) read(next.thread_id);
          patchThread(next.thread_id, { unread_count: 0, last_message_body: next.body, last_message_at: next.created_at });
          await scroll();
          return;
        }

        if (hasThread(next.thread_id)) {
          const unread = next.author_id === uid ? 0 : (threads.value.find((item) => item.id === next.thread_id)?.unread_count ?? 0) + 1;
          const cached = threadMessages.value[next.thread_id];
          if (cached && !cached.some((item) => item.id === next.id)) setMessages(next.thread_id, [...cached, next]);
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

watch(createOpen, (value) => !value && ((selectedIds.value = []), (groupTitle.value = ""), (groupIcon.value = null), (groupIconRemoved.value = false)));

watch(settingsOpen, (value) => {
  if (value) settingsTitle.value = activeThread.value?.title || "";
  settingsUserId.value = "";
  settingsIcon.value = null;
  settingsIconRemoved.value = false;
});
</script>

<template>
  <section class="flex h-full min-h-0">
    <aside class="flex w-72 shrink-0 flex-col gap-2 border-r border-black/10 p-3">
      <button class="border border-black bg-black px-3 py-2 text-sm text-white" @click="createOpen = true">Yeni mesaj</button>

      <button
        v-for="thread in sortedThreads"
        :key="thread.id"
        class="px-3 py-2 text-left"
        :class="thread.id === activeId ? 'bg-black/5' : 'hover:bg-black/5'"
        @click="open(thread.id)">
        <div class="flex items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2">
            <UiAvatar v-if="isGroupThread(thread)" :path="thread.icon_path" :bucket="iconBucket" :name="title(thread)" size="xs" class="size-7 shrink-0" />
            <div class="truncate font-medium">{{ title(thread) }}</div>
          </div>
          <div v-if="thread.unread_count" class="min-w-5 rounded-full bg-black px-1.5 text-center text-[11px] leading-5 text-white">{{ thread.unread_count }}</div>
        </div>
        <div class="truncate text-sm" :class="typingText(thread, true) || thread.unread_count ? 'font-medium text-black' : 'text-black/50'">
          {{ typingText(thread, true) || thread.last_message_body || "Mesaj yok" }}
        </div>
      </button>
    </aside>

    <main class="flex min-w-0 flex-1 flex-col bg-white">
      <div v-if="!activeThread" class="m-auto text-sm text-black/40">Bir sohbet seç.</div>

      <template v-else>
        <header class="border-b border-black/10 px-4 py-3">
          <div class="flex items-start justify-between gap-3">
            <div class="flex min-w-0 items-start gap-3">
              <UiAvatar v-if="isGroupThread(activeThread)" :path="activeThread.icon_path" :bucket="iconBucket" :name="title(activeThread)" size="sm" class="size-9 shrink-0" />
              <div class="min-w-0">
                <div class="truncate font-medium">{{ title(activeThread) }}</div>
                <div v-if="typingText(activeThread)" class="text-xs text-black/45">{{ typingText(activeThread) }}</div>
              </div>
            </div>

            <div class="flex items-center gap-2">
              <button v-if="isGroupThread(activeThread)" class="px-2 py-1 text-xs text-black/45 hover:bg-black/5 hover:text-black" @click="settingsOpen = true">Ayarlar</button>
              <button class="px-2 py-1 text-xs text-black/45 hover:bg-black/5 hover:text-black" @click="remove">Sil</button>
            </div>
          </div>
        </header>

        <div ref="listEl" class="min-h-0 flex-1 space-y-2 overflow-auto p-3">
          <div v-for="message in messages" :key="message.id" class="flex" :class="message.author_id === meId ? 'justify-end' : 'justify-start'">
            <div class="max-w-[75%] px-3 py-2 text-sm" :class="message.author_id === meId ? 'bg-black text-white' : 'border border-black/10 bg-white'">
              <div class="whitespace-pre-wrap">{{ message.body }}</div>
              <div class="mt-1 flex items-center justify-end gap-2 text-[11px] opacity-60">
                <button v-if="message.author_id === meId" class="transition hover:opacity-100" @click="removeMessage(message.id)">Sil</button>
                <NuxtTime :datetime="message.created_at" locale="tr-TR" hour="2-digit" minute="2-digit" />
              </div>
            </div>
          </div>
        </div>

        <form class="flex gap-2 border-t border-black/10 p-3" @submit.prevent="send">
          <textarea
            v-model="input"
            rows="1"
            class="min-h-10 flex-1 resize-none border border-black/10 px-3 py-2 text-sm outline-none"
            placeholder="Mesaj yaz..."
            @keydown.enter.exact.prevent="send" />
          <button class="border border-black bg-black px-4 text-sm text-white" :disabled="!input.trim()">Gonder</button>
        </form>
      </template>
    </main>

    <UModal :open="createOpen" @update:open="createOpen = $event" :ui="{ content: 'max-w-md overflow-hidden ring-0', overlay: 'bg-black/10' }">
      <template #content>
        <section class="space-y-4 p-5">
          <header class="flex items-center justify-between">
            <p class="font-semibold">Yeni mesaj</p>
            <button type="button" class="inline-flex size-9 items-center justify-center hover:bg-black/5" aria-label="Yeni mesaj modalını kapat" @click="createOpen = false">
              <UIcon name="i-akar-icons-cross" class="size-4" />
            </button>
          </header>

          <div class="space-y-2 border border-black/10 p-2">
            <label v-for="user in users" :key="user.auth_user_id" class="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-black/5">
              <input v-model="selectedIds" type="checkbox" :value="user.auth_user_id" class="size-4 rounded border-black/20" />
              <span class="text-sm">{{ name(user) }}</span>
            </label>
          </div>

          <input v-if="selectedIds.length > 1" v-model="groupTitle" class="h-10 w-full border border-black/10 px-3 text-sm" placeholder="Grup adı" />

          <div v-if="selectedIds.length > 1" class="border border-black/10 p-3">
            <div class="mb-2 text-xs text-black/45">Grup ikonu</div>
            <AppProfileAvatarSection
              v-model:selected-file="groupIcon"
              v-model:remove-avatar="groupIconRemoved"
              name="Grup"
              :bucket="iconBucket"
              preview-alt="Grup ikonu"
              select-label="Ikon sec"
              remove-label="Ikonu kaldir" />
          </div>

          <div class="flex justify-end">
            <button type="button" class="border border-black bg-black px-4 py-2 text-sm text-white disabled:opacity-50" :disabled="!canStart" @click="start">Ac</button>
          </div>
        </section>
      </template>
    </UModal>

    <UModal :open="settingsOpen" @update:open="settingsOpen = $event" :ui="{ content: 'max-w-md overflow-hidden ring-0', overlay: 'bg-black/10' }">
      <template #content>
        <section class="space-y-4 p-5">
          <header class="flex items-center justify-between">
            <p class="font-semibold">Grup ayarlari</p>
            <button type="button" class="inline-flex size-9 items-center justify-center hover:bg-black/5" @click="settingsOpen = false">
              <UIcon name="i-akar-icons-cross" class="size-4" />
            </button>
          </header>

          <label class="flex flex-col gap-1 border border-black/10 p-3">
            <span class="text-xs text-black/45">Grup adı</span>
            <div class="flex gap-2">
              <input v-model="settingsTitle" class="min-w-0 flex-1 outline-none" placeholder="Grup adı" />
              <button
                class="border border-black bg-black px-3 text-sm text-white disabled:opacity-50"
                :disabled="!settingsTitle.trim() && !settingsIcon && !settingsIconRemoved"
                @click="saveSettings">
                Kaydet
              </button>
            </div>
          </label>

          <div class="border border-black/10 p-3">
            <div class="mb-2 text-xs text-black/45">Grup ikonu</div>
            <AppProfileAvatarSection
              v-model:selected-file="settingsIcon"
              v-model:remove-avatar="settingsIconRemoved"
              :avatar-path="activeThread?.icon_path"
              :name="title(activeThread)"
              :bucket="iconBucket"
              preview-alt="Grup ikonu"
              select-label="Ikon sec"
              remove-label="Ikonu kaldir" />
          </div>

          <div class="space-y-2">
            <div class="font-medium">Uyeler</div>
            <div v-for="user in groupUsers" :key="user.auth_user_id" class="flex items-center justify-between border border-black/10 px-3 py-2 text-sm">
              <div>{{ name(user) }}</div>
              <button class="text-black/45 transition hover:text-black" @click="removeParticipant(user.auth_user_id)">Cikar</button>
            </div>
          </div>

          <div class="flex gap-2">
            <select v-model="settingsUserId" class="h-10 min-w-0 flex-1 border border-black/10 px-3 text-sm">
              <option value="">Kullanıcı seç</option>
              <option v-for="user in availableGroupUsers" :key="user.auth_user_id" :value="user.auth_user_id">{{ name(user) }}</option>
            </select>
            <button class="border border-black bg-black px-3 text-sm text-white disabled:opacity-50" :disabled="!settingsUserId" @click="addParticipant">Ekle</button>
          </div>
        </section>
      </template>
    </UModal>
  </section>
</template>
