<script setup lang="ts">
useSeoMeta({ title: "Mesajlar" });

const supabase = useSupabaseClient();
const { me, users: workspaceUsers } = useWorkspace();

const asArray = <T,>(x: unknown) => (Array.isArray(x) ? (x as T[]) : []);
const fullName = (u?: Pick<ChatPerson, "first_name" | "last_name"> | null) => `${u?.first_name ?? ""} ${u?.last_name ?? ""}`.trim();

const meId = computed(() => me.value?.auth_user_id || "");
const orgId = computed(() => me.value?.org_id || "");

const q = useState("messages:q", () => "");
const input = useState("messages:input", () => "");
const threads = useState<ChatThread[]>("messages:threads", () => []);
const messages = useState<ChatMessage[]>("messages:list", () => []);
const draft = useState<ChatDraft | null>("messages:draft", () => null);
const activeId = useState("messages:activeId", () => "");
const threadParticipants = useState<Record<string, ChatParticipant[]>>("messages:participants", () => ({}));
const threadsLoading = useState("messages:threadsLoading", () => false);

const showNewChat = useState("messages:newChatOpen", () => false);
const newTitle = useState("messages:newTitle", () => "");
const newChatQuery = useState("messages:newChatQuery", () => "");
const selectedIds = useState<string[]>("messages:selectedIds", () => []);
const newStep = useState<1 | 2>("messages:newStep", () => 1);

const typingIds = useState<Record<string, number>>("messages:typingIds", () => ({}));
const groupOpen = useState("messages:groupOpen", () => false);
const groupTitle = useState("messages:groupTitle", () => "");
const groupBusy = useState("messages:groupBusy", () => false);

const listEl = ref<HTMLElement | null>(null);
const activeThread = computed(() => threads.value.find((t) => t.id === activeId.value) ?? null);
const activeParticipants = computed(() => threadParticipants.value[activeId.value] ?? []);
const activeOthers = computed(() => activeParticipants.value.filter((p) => p.auth_user_id !== meId.value));
const newType = computed<ChatThreadType>(() => (selectedIds.value.length > 1 ? "group" : "dm"));

const orgUsers = computed<ChatPerson[]>(() =>
  (workspaceUsers.value || [])
    .filter((u) => u.auth_user_id !== meId.value)
    .map((u) => ({
      auth_user_id: u.auth_user_id,
      first_name: u.first_name || "",
      last_name: u.last_name || "",
      description: u.description || "",
      avatar_path: u.avatar_path ?? null,
    })),
);

const selectedUsers = computed(() => orgUsers.value.filter((u) => selectedIds.value.includes(u.auth_user_id)));
const draftGroupNames = computed(() => [...(draft.value?.users.map((u) => fullName(u)).filter(Boolean) ?? []), "Sen"].join(", "));
const filteredOrgUsers = computed(() =>
  !newChatQuery.value.trim()
    ? orgUsers.value
    : orgUsers.value.filter((u) => `${u.first_name} ${u.last_name} ${u.description}`.toLowerCase().includes(newChatQuery.value.trim().toLowerCase())),
);

const filteredThreads = computed(() => {
  const needle = q.value.trim().toLowerCase();
  return (
    needle ? threads.value.filter((t) => `${t.display_title || t.title || ""} ${t.last_message_body || ""} ${t.type}`.toLowerCase().includes(needle)) : threads.value.slice()
  ).sort((a, b) => (b.last_message_at ? new Date(b.last_message_at).getTime() : 0) - (a.last_message_at ? new Date(a.last_message_at).getTime() : 0));
});

const timeline = computed<ChatTimelineItem[]>(() => {
  const items: ChatTimelineItem[] = [];
  let last = "";
  for (const msg of messages.value) {
    const d = new Date(msg.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (key !== last) {
      last = key;
      const today = new Date();
      const diff = Math.round(
        (new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86400000,
      );
      items.push({
        kind: "day",
        key: `day:${key}`,
        label: diff === 0 ? "Bugün" : diff === -1 ? "Dün" : d.toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric", weekday: "long" }),
      });
    }
    items.push({ kind: "msg", key: `msg:${msg.id}`, msg });
  }
  return items;
});

const participantOf = (userId: string) => activeParticipants.value.find((p) => p.auth_user_id === userId);
const threadPeople = (threadId: string) => threadParticipants.value[threadId] ?? [];
const otherOf = (threadId: string) => threadPeople(threadId).find((p) => p.auth_user_id && p.auth_user_id !== meId.value) ?? null;

const nameOf = (userId: string) => fullName(participantOf(userId)) || "Birisi";
const avatarPathOf = (userId: string) => participantOf(userId)?.avatar_path ?? null;
const dmAvatarPathOfThread = (threadId: string) => otherOf(threadId)?.avatar_path ?? null;
const groupAvatarsOfThread = (threadId: string) =>
  threadPeople(threadId)
    .filter((p) => p.auth_user_id !== meId.value)
    .slice(0, 3);

const threadTitle = (t: ChatThread) => t.display_title || t.title || (t.type === "dm" ? fullName(otherOf(t.id)) || "DM" : "Grup");

const headerTitle = computed(() => {
  if (draft.value) return draft.value.type === "dm" ? fullName(draft.value.users[0]) || "DM" : draft.value.title?.trim() || "Grup";
  return (
    activeThread.value?.display_title ||
    activeThread.value?.title ||
    (activeThread.value?.type === "dm" ? fullName(activeOthers.value[0]) || "DM" : activeThread.value?.type === "group" ? "Grup" : "Sohbet")
  );
});

const headerSubtitle = computed(() => {
  if (draft.value) return draft.value.type === "dm" ? draft.value.users[0]?.description || "" : draftGroupNames.value;
  return activeThread.value?.type === "dm"
    ? activeOthers.value[0]?.description || ""
    : activeThread.value?.type === "group"
      ? activeParticipants.value
          .map((p) => (p.auth_user_id === meId.value ? "Sen" : fullName(p)))
          .filter(Boolean)
          .join(", ")
      : "";
});

const headerGroupAvatars = computed(() =>
  draft.value?.type === "group" ? draft.value.users.slice(0, 3) : activeThread.value?.type === "group" ? activeOthers.value.slice(0, 3) : [],
);
const headerSingleAvatar = computed(() => {
  const other = draft.value?.type === "dm" ? draft.value.users[0] : activeOthers.value[0];
  return { avatar_path: other?.avatar_path ?? null, alt: fullName(other) || "" };
});

const typingText = computed(() => {
  const names = Object.keys(typingIds.value)
    .filter((id) => id && id !== meId.value)
    .map(nameOf);
  return !names.length
    ? ""
    : names.length === 1
      ? `${names[0]} yazıyor…`
      : names.length === 2
        ? `${names[0]} ve ${names[1]} yazıyor…`
        : `${names.slice(0, 2).join(", ")} ve ${names.length - 2} kişi yazıyor…`;
});

const scrollToBottom = async () => {
  await nextTick();
  if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight;
};

const resetRightPane = () => ((messages.value = []), (input.value = ""));

const fetchParticipants = async (threadId: string, force = false) => {
  if (!threadId || (!force && threadParticipants.value[threadId])) return;
  threadParticipants.value[threadId] = asArray<ChatParticipant>(await $fetch(`/api/chat/threads/${threadId}/participants`).catch(() => []));
};

const refreshThreads = async () => {
  threadsLoading.value = true;
  try {
    const incoming = asArray<ChatThread>(await $fetch("/api/chat/threads").catch(() => []));
    const prev = new Map(threads.value.map((t) => [t.id, t] as const));
    threads.value = incoming.map((t) => {
      const old = prev.get(t.id);
      if (!old) return t;
      if (!t.last_message_at && old.last_message_at) return { ...t, last_message_at: old.last_message_at, last_message_body: old.last_message_body, unread: old.unread };
      return old.unread === 0 && old.last_message_at && t.last_message_at === old.last_message_at ? { ...t, unread: 0 } : t;
    });
    await Promise.all(threads.value.map((t) => fetchParticipants(t.id)));
  } finally {
    threadsLoading.value = false;
  }
};

let refreshTimer: ReturnType<typeof setTimeout> | null = null;
const refreshThreadsSoon = () => {
  if (refreshTimer) return;
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    refreshThreads();
  }, 250);
};

const touchThread = (threadId: string, body: string, at: string, meta?: ChatThreadMeta, outgoing = false) => {
  const current = threads.value.find((t) => t.id === threadId);
  if (!current) {
    if (!meta) return refreshThreadsSoon();
    return void (threads.value = [
      {
        id: threadId,
        type: meta.type,
        title: meta.title ?? null,
        display_title: meta.display_title ?? null,
        last_message_at: at,
        last_message_body: body,
        created_at: at,
        unread: outgoing || activeId.value === threadId ? 0 : 1,
      },
      ...threads.value,
    ]);
  }
  threads.value = [
    { ...current, last_message_at: at, last_message_body: body, unread: outgoing || activeId.value === threadId ? 0 : (current.unread || 0) + 1 },
    ...threads.value.filter((t) => t.id !== threadId),
  ];
};

const markRead = async (threadId: string) => {
  if (!threadId) return;
  await $fetch(`/api/chat/threads/${threadId}/read`, { method: "POST" }).catch(() => {});
  const t = threads.value.find((x) => x.id === threadId);
  if (t) t.unread = 0;
};

const fetchMessages = async (threadId: string) => {
  if (!threadId) return;
  messages.value = asArray<ChatMessage>(await $fetch(`/api/chat/threads/${threadId}/messages`).catch(() => []));
  await scrollToBottom();
  await markRead(threadId);
};

const setActive = async (id: string) => {
  if (!id) return;
  draft.value = null;
  activeId.value = id;
  await Promise.all([fetchParticipants(id), fetchMessages(id)]);
};

const ensureThread = async () => {
  if (activeId.value) return activeId.value;
  if (!draft.value) throw new Error("No draft selected");
  const res = await $fetch<{ id: string }>("/api/chat/threads", {
    method: "POST",
    body: { type: draft.value.type, participantIds: draft.value.participantIds, ...(draft.value.type === "group" ? { title: draft.value.title } : {}) },
  });
  draft.value = null;
  activeId.value = res.id;
  await fetchParticipants(res.id, true);
  return res.id;
};

const send = async () => {
  const text = input.value.trim();
  if (!text || !meId.value) return;
  input.value = "";
  const meta = draft.value ? { type: draft.value.type, title: draft.value.type === "group" ? draft.value.title : null } : undefined;
  const threadId = await ensureThread();
  const optimistic: ChatMessage = { id: crypto.randomUUID(), author_id: meId.value, body: text, created_at: new Date().toISOString(), pending: true };
  messages.value.push(optimistic);
  await scrollToBottom();
  touchThread(threadId, text, optimistic.created_at, meta, true);
  try {
    const real = await $fetch<ChatMessage>(`/api/chat/threads/${threadId}/messages`, { method: "POST", body: { body: text } });
    const i = messages.value.findIndex((m) => m.id === optimistic.id);
    if (i !== -1) messages.value[i] = real;
    await markRead(threadId);
  } catch (error) {
    messages.value = messages.value.filter((m) => m.id !== optimistic.id);
    input.value = text;
    throw error;
  }
};

const onComposerKeydown = async (e: KeyboardEvent) => {
  if (e.isComposing || e.key !== "Enter" || e.shiftKey) return;
  e.preventDefault();
  if ((!activeId.value && !draft.value) || !input.value.trim()) return;
  await send();
};

const deleteMessage = async (id: string) => {
  const msg = messages.value.find((m) => m.id === id);
  if (!msg || msg.pending) return;
  const backup = messages.value.slice();
  messages.value = messages.value.filter((m) => m.id !== id);
  try {
    await $fetch(`/api/chat/messages/${id}/delete`, { method: "POST" });
  } catch {
    messages.value = backup;
  }
};

const deleteThread = async (threadId: string) => {
  const thread = threads.value.find((t) => t.id === threadId);
  if (!thread || thread.type !== "dm") return;
  const backup = threads.value.slice();
  threads.value = threads.value.filter((t) => t.id !== threadId);
  if (activeId.value === threadId) {
    activeId.value = "";
    draft.value = null;
    resetRightPane();
  }
  try {
    await $fetch(`/api/chat/threads/${threadId}`, { method: "DELETE" });
  } catch {
    threads.value = backup;
  }
};

const toggleUser = (id: string) => (selectedIds.value = selectedIds.value.includes(id) ? selectedIds.value.filter((x) => x !== id) : [...selectedIds.value, id]);

const createDraft = () => {
  draft.value = { type: newType.value, title: newType.value === "group" ? newTitle.value.trim() : "", participantIds: [...selectedIds.value], users: selectedUsers.value };
  showNewChat.value = false;
  activeId.value = "";
  resetRightPane();
};

const openGroup = () => {
  if (activeThread.value?.type !== "group") return;
  groupTitle.value = (activeThread.value.title || activeThread.value.display_title || "").trim();
  groupOpen.value = true;
};

const renameGroup = async () => {
  const thread = activeThread.value;
  const title = groupTitle.value.trim();
  if (!thread || thread.type !== "group" || !title) return;
  groupBusy.value = true;
  try {
    const updated = await $fetch<{ id: string; title: string }>(`/api/chat/threads/${thread.id}`, { method: "PATCH", body: { title } });
    const local = threads.value.find((t) => t.id === updated.id);
    if (local) local.title = updated.title;
    groupOpen.value = false;
    await refreshThreads();
  } finally {
    groupBusy.value = false;
  }
};

const leaveGroup = async () => {
  const thread = activeThread.value;
  if (!thread || thread.type !== "group") return;
  groupBusy.value = true;
  try {
    await $fetch(`/api/chat/threads/${thread.id}/leave`, { method: "POST" });
    threads.value = threads.value.filter((t) => t.id !== thread.id);
    groupOpen.value = false;
    if (activeId.value === thread.id) {
      activeId.value = "";
      resetRightPane();
    }
  } finally {
    groupBusy.value = false;
  }
};

const deleteGroup = async () => {
  const thread = activeThread.value;
  if (!thread || thread.type !== "group") return;
  groupBusy.value = true;
  try {
    await $fetch(`/api/chat/threads/${thread.id}`, { method: "DELETE" });
    threads.value = threads.value.filter((t) => t.id !== thread.id);
    groupOpen.value = false;
    if (activeId.value === thread.id) {
      activeId.value = "";
      resetRightPane();
    }
  } finally {
    groupBusy.value = false;
  }
};

const cleanupTyping = () => (typingIds.value = Object.fromEntries(Object.entries(typingIds.value).filter(([, exp]) => exp > Date.now())));

let listChannel: any = null;
let activeChannel: any = null;

const unsubscribeList = async () => listChannel && (await supabase.removeChannel(listChannel), (listChannel = null));
const unsubscribeActive = async () => activeChannel && (await supabase.removeChannel(activeChannel), (activeChannel = null), (typingIds.value = {}));

const subscribeThreadList = () => {
  if (!orgId.value || !meId.value) return;
  listChannel = supabase
    .channel(`chat:list:${orgId.value}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `org_id=eq.${orgId.value}` }, async ({ new: row }: any) => {
      if (!row?.thread_id) return;
      touchThread(row.thread_id, row.body, row.created_at, undefined, row.author_id === meId.value);
      if (row.thread_id === activeId.value) await markRead(row.thread_id);
    })
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_participants", filter: `user_id=eq.${meId.value}` }, refreshThreadsSoon)
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_participants", filter: `user_id=eq.${meId.value}` }, refreshThreadsSoon)
    .subscribe();
};

const subscribeActiveThread = (threadId: string) => {
  if (!threadId || !meId.value) return;
  typingIds.value = {};
  activeChannel = supabase
    .channel(`chat:${threadId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `thread_id=eq.${threadId}` }, async ({ new: msg }: any) => {
      if (!msg?.id || messages.value.some((m) => m.id === msg.id)) return;
      if (msg.author_id !== meId.value) {
        messages.value.push(msg);
        await scrollToBottom();
      }
      touchThread(threadId, msg.body, msg.created_at, undefined, msg.author_id === meId.value);
      await markRead(threadId);
    })
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "chat_messages", filter: `thread_id=eq.${threadId}` },
      ({ new: row }: any) => row?.deleted_at && (messages.value = messages.value.filter((m) => m.id !== row.id)),
    )
    .on("broadcast", { event: "typing" }, ({ payload }: any) => {
      const from = payload?.user_id as string | undefined;
      if (!from || from === meId.value) return;
      typingIds.value = { ...typingIds.value, [from]: Date.now() + 2000 };
    })
    .subscribe();
};

watch(
  () => showNewChat.value,
  (open) => open && ((newTitle.value = ""), (newChatQuery.value = ""), (selectedIds.value = []), (newStep.value = 1)),
);
watch(
  () => selectedIds.value.length,
  (len) => len < 2 && newStep.value === 2 && (newStep.value = 1),
);
watch(
  () => activeId.value,
  async (id, prev) => (prev && (await unsubscribeActive()), id && subscribeActiveThread(id)),
);

let lastTypingSentAt = 0;
watch(
  () => input.value,
  async (val) => {
    if (!activeChannel || !val?.trim()) return;
    const now = Date.now();
    if (now - lastTypingSentAt < 450) return;
    lastTypingSentAt = now;
    await activeChannel.send({ type: "broadcast", event: "typing", payload: { user_id: meId.value } });
  },
);

const typingTimer = setInterval(cleanupTyping, 700);

watch(
  () => [orgId.value, meId.value] as const,
  async ([org, uid]) => {
    await unsubscribeList();
    if (!org || !uid) return;
    await refreshThreads();
    subscribeThreadList();
  },
  { immediate: true },
);

onScopeDispose(async () => {
  clearInterval(typingTimer);
  await unsubscribeActive();
  await unsubscribeList();
});
</script>

<template>
  <section class="flex h-full w-full">
    <aside class="flex w-md flex-col overflow-auto border-r border-black/15 p-4">
      <div class="mb-3 flex items-center justify-between gap-2">
        <div class="text-[22px] font-normal">Mesajlar</div>
        <button
          type="button"
          class="hover:bg-desert-storm-50 inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition"
          @click="showNewChat = true">
          <UiSystemIcon name="plus.circle" weight="medium" class="size-6 text-black" />
        </button>
      </div>
      <UInput
        v-model="q"
        placeholder="Mesaj ara ya da yeni mesaj yaz..."
        class="bg-desert-storm-50 mb-3 w-full rounded-full"
        :ui="{ trailing: 'pe-1', leading: 'ps-4', base: 'py-2 placeholder:text-black/60 placeholder:text-sm' }"
        size="xl"
        variant="none">
        <template #leading>
          <UiSystemIcon name="magnifyingglass" weight="medium" class="size-4 text-black/60" />
        </template>
        <template v-if="q" #trailing>
          <div class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-black/60 transition hover:bg-black/10 hover:text-black" @click="q = ''">
            <UiSystemIcon name="xmark" weight="medium" class="size-3.5" />
          </div>
        </template>
      </UInput>

      <div v-if="threadsLoading && !threads.length" class="space-y-2">
        <div v-for="i in 6" :key="i" class="flex items-center gap-3 rounded-2xl p-3">
          <div class="size-12 animate-pulse rounded-full bg-black/10"></div>
          <div class="min-w-0 flex-1 space-y-2">
            <div class="h-4 w-2/5 animate-pulse rounded bg-black/10"></div>
            <div class="h-3 w-4/5 animate-pulse rounded bg-black/10"></div>
          </div>
        </div>
      </div>

      <div v-else-if="!filteredThreads.length" class="flex flex-1 items-center justify-center font-medium text-black/40">Mesaj yok</div>

      <TransitionGroup v-else name="list" tag="div" class="space-y-1">
        <div
          v-for="t in filteredThreads"
          :key="t.id"
          class="group hover:bg-desert-storm-50 relative w-full cursor-pointer rounded-2xl p-3 text-left transition"
          :class="t.id === activeId ? 'bg-desert-storm-50' : 'bg-transparent'"
          @click="setActive(t.id)">
          <div class="flex items-center gap-3">
            <UAvatarGroup v-if="t.type === 'group'" size="3xl" class="shrink-0">
              <UiAvatar v-for="u in groupAvatarsOfThread(t.id)" :key="u.auth_user_id" :path="u.avatar_path" :name="fullName(u)" />
            </UAvatarGroup>
            <UiAvatar v-else :path="dmAvatarPathOfThread(t.id)" :name="fullName(otherOf(t.id)) || 'DM'" size="3xl" class="shrink-0" />

            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <div class="truncate text-base">{{ threadTitle(t) }}</div>
                <div
                  class="shrink-0 text-xs transition-transform duration-200"
                  :class="[(t.unread || 0) > 0 ? 'text-green-600' : 'text-black/70', t.type === 'dm' ? 'group-hover:-translate-x-6' : '']">
                  <NuxtTime :datetime="t.last_message_at || ''" locale="tr-TR" relative />
                </div>
              </div>

              <div class="flex items-center justify-between gap-2">
                <div class="truncate text-black/60">{{ t.last_message_body || (t.type === "dm" ? "DM" : "Grup") }}</div>
                <Transition name="scale">
                  <UKbd v-if="(t.unread || 0) > 0" class="rounded-full" variant="solid" color="success" size="sm">{{ t.unread }}</UKbd>
                </Transition>
              </div>
            </div>
          </div>

          <button
            v-if="t.type === 'dm'"
            type="button"
            class="absolute top-3.5 right-3.5 cursor-pointer text-black/40 opacity-0 transition group-hover:opacity-100 hover:text-black"
            @click.stop="deleteThread(t.id)">
            sil
          </button>
        </div>
      </TransitionGroup>
    </aside>

    <main class="flex-1">
      <Transition name="page" mode="out-in">
        <div v-if="!activeId && !draft" key="empty" class="bg-desert-storm-50 flex h-full flex-col items-center justify-between px-6 py-10 text-center">
          <div />

          <div class="flex flex-col items-center">
            <UiSystemIcon name="bubble.left.and.text.bubble.right.fill" weight="medium" class="size-40 text-black/20" />
            <p class="mt-4 text-4xl font-light">Mesajlaşmaya Başla</p>
            <p class="mt-4 text-black/70">Ekibinizle doğrudan yazışın, grup sohbetleri oluşturun ve konuşmaları tek yerde takip edin.</p>
          </div>

          <div class="flex items-center gap-2 text-black/50">
            <UiSystemIcon name="lock" weight="medium" class="size-5" />
            <p>Mesajlarınız, ekip içinde güvenli şekilde görüntülenir.</p>
          </div>
        </div>

        <div v-else key="message" class="bg-desert-storm-75 flex h-full flex-col bg-[url(/chat3.svg)] bg-size-[300px]">
          <header class="flex items-center justify-between bg-white px-4 py-2.5 shadow">
            <div class="flex min-w-0 items-center gap-3">
              <UAvatarGroup v-if="headerGroupAvatars.length" size="xl" class="shrink-0">
                <UiAvatar v-for="u in headerGroupAvatars" :key="u.auth_user_id" :path="u.avatar_path" :name="fullName(u)" />
              </UAvatarGroup>
              <UiAvatar v-else :path="headerSingleAvatar.avatar_path" :name="headerSingleAvatar.alt" size="xl" class="shrink-0" />

              <div class="min-w-0">
                <div class="truncate text-base">{{ headerTitle }}</div>
                <div v-if="headerSubtitle" class="truncate text-xs text-black/70">{{ headerSubtitle }}</div>
              </div>
            </div>

            <UButton
              v-if="activeThread?.type === 'group'"
              class="cursor-pointer"
              icon="i-akar-icons-settings-horizontal"
              color="neutral"
              variant="link"
              size="sm"
              @click="openGroup" />
          </header>

          <div ref="listEl" class="min-h-0 flex-1 overflow-auto px-16 py-8">
            <div class="space-y-3">
              <template v-for="it in timeline" :key="it.key">
                <div v-if="it.kind === 'day'" class="flex justify-center py-2">
                  <div class="rounded-lg bg-white px-2 py-1 text-xs font-medium text-black/70 shadow">
                    {{ it.label }}
                  </div>
                </div>

                <div v-else class="flex items-end gap-2" :class="it.msg.author_id === meId ? 'justify-end' : 'justify-start'">
                  <div v-if="activeThread?.type === 'group' && it.msg.author_id !== meId" class="shrink-0 self-start">
                    <UiAvatar :path="avatarPathOf(it.msg.author_id)" :name="nameOf(it.msg.author_id)" size="xs" />
                  </div>

                  <div class="max-w-[78%]">
                    <div class="group relative rounded-2xl px-3 py-2 shadow" :class="it.msg.author_id === meId ? 'bg-snowy-mint-100 rounded-tr-md' : 'rounded-tl-md bg-white'">
                      <div v-if="activeThread?.type === 'group' && it.msg.author_id !== meId" class="font-semibold text-black/30">{{ nameOf(it.msg.author_id) }}</div>
                      <div class="font-medium wrap-break-word whitespace-pre-wrap">{{ it.msg.body }}</div>
                      <NuxtTime :datetime="it.msg.created_at" relative locale="tr" class="mt-1 flex justify-end text-xs text-black/50" />

                      <button
                        v-if="it.msg.author_id === meId"
                        type="button"
                        class="absolute top-2 right-2 flex size-5 items-center justify-center rounded bg-black/30 opacity-0 transition group-hover:opacity-100"
                        @click="deleteMessage(it.msg.id)">
                        <UIcon name="i-akar-icons-trash-can" class="size-2.5 text-white" />
                      </button>
                    </div>
                  </div>
                </div>
              </template>
            </div>
          </div>

          <Transition name="fade">
            <span v-if="typingText" class="mx-6 mb-3">{{ typingText }}</span>
          </Transition>

          <form @submit.prevent="send" class="m-3 mt-0 flex items-center justify-between gap-2 rounded-full bg-white p-1.5 shadow-md">
            <UTextarea
              v-model="input"
              :ui="{ base: 'placeholder:text-black/70 placeholder:font-light' }"
              autoresize
              :rows="1"
              :placeholder="draft ? 'İlk mesajı yaz…' : 'Mesaj yaz…'"
              size="xl"
              class="flex-1 font-medium"
              variant="none"
              :disabled="!activeId && !draft"
              @keydown="onComposerKeydown" />

            <Transition name="fade">
              <button
                v-if="input.trim()"
                type="submit"
                class="inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-black transition hover:scale-105 disabled:opacity-20">
                <UiSystemIcon name="paperplane.fill" weight="medium" class="-ml-1 size-6 rotate-45 text-white" />
              </button>
            </Transition>
          </form>
        </div>
      </Transition>
    </main>

    <UModal
      v-model:open="showNewChat"
      :ui="{
        content: 'w-xs rounded-3xl ring-0',
        overlay: 'bg-black/10 backdrop-blur-sm',
      }">
      <template #content>
        <div class="flex min-h-96 flex-col p-5">
          <div class="mb-4 flex items-center justify-between">
            <div class="font-medium">Yeni Mesaj</div>
            <UButton icon="i-lucide-x" color="neutral" class="cursor-pointer" variant="ghost" @click="showNewChat = false" />
          </div>

          <Transition name="step" mode="out-in">
            <div v-if="newStep === 1" key="step-1" class="flex flex-1 flex-col gap-3">
              <UInput v-model="newChatQuery" placeholder="Kullanıcı ara…" />

              <div class="flex flex-1 flex-col gap-2 overflow-y-auto">
                <button
                  v-for="u in filteredOrgUsers"
                  :key="u.auth_user_id"
                  type="button"
                  class="flex cursor-pointer items-center justify-between rounded-2xl px-3 py-2 text-left transition"
                  :class="selectedIds.includes(u.auth_user_id) ? 'bg-black/5' : 'hover:bg-black/5'"
                  @click="toggleUser(u.auth_user_id)">
                  <div class="flex min-w-0 items-center gap-3">
                    <UiAvatar :path="u.avatar_path" :name="fullName(u)" size="sm" />

                    <div class="min-w-0">
                      <div class="truncate font-medium">
                        {{ fullName(u) }}
                      </div>
                      <div class="text-muted truncate text-xs">
                        {{ u.description }}
                      </div>
                    </div>
                  </div>

                  <div
                    class="flex size-5 items-center justify-center rounded-full border transition"
                    :class="selectedIds.includes(u.auth_user_id) ? 'border-black/20 bg-green-500' : 'border-default'">
                    <UiSystemIcon v-if="selectedIds.includes(u.auth_user_id)" name="checkmark" weight="medium" class="size-2 text-white" />
                  </div>
                </button>
              </div>
            </div>

            <div v-else key="step-2" class="flex flex-1 flex-col gap-4">
              <div class="space-y-2">
                <div class="font-medium">Grup adı</div>
                <UInput v-model="newTitle" placeholder="Grup adı (opsiyonel)" class="w-full" />
              </div>

              <div class="bg-muted/50 flex items-center gap-3 rounded-2xl p-3">
                <UAvatarGroup :max="5">
                  <UiAvatar v-for="u in selectedUsers" :key="u.auth_user_id" :path="u.avatar_path" :name="fullName(u)" size="sm" />
                </UAvatarGroup>

                <div class="min-w-0">
                  <div class="font-medium">
                    {{ newTitle.trim() || `${selectedUsers.length} üye` }}
                  </div>

                  <div class="text-muted truncate text-xs">
                    {{ selectedUsers.map((u) => fullName(u)).join(", ") }}
                  </div>
                </div>
              </div>
            </div>
          </Transition>

          <div class="mt-5 flex gap-2">
            <UButton v-if="newStep === 2" class="cursor-pointer rounded-full" label="Geri" color="neutral" variant="subtle" @click="newStep = 1" />

            <UButton
              class="w-full cursor-pointer justify-center rounded-full"
              :trailing-icon="newStep === 1 && newType === 'group' ? 'i-akar-icons-arrow-right' : undefined"
              :label="newStep === 2 ? 'Grubu Oluştur' : newType === 'dm' ? 'DM Başlat' : 'Devam'"
              color="neutral"
              variant="solid"
              :disabled="newStep === 2 ? selectedIds.length < 2 : newType === 'dm' ? selectedIds.length !== 1 : selectedIds.length < 2"
              @click="newType === 'group' && newStep === 1 ? (newStep = 2) : createDraft()" />
          </div>
        </div>
      </template>
    </UModal>

    <UModal
      v-model:open="groupOpen"
      :ui="{
        content: 'w-xs rounded-3xl ring-0',
        overlay: 'bg-black/10 backdrop-blur-sm',
      }">
      <template #content>
        <div class="flex min-h-96 flex-col p-5">
          <div class="mb-4 flex items-center justify-between">
            <div class="font-medium">
              {{ activeThread?.title || activeThread?.display_title || "Grup Ayarları" }}
            </div>

            <UButton icon="i-lucide-x" color="neutral" variant="ghost" @click="groupOpen = false" />
          </div>

          <div class="flex flex-1 flex-col gap-4">
            <div class="space-y-2">
              <div class="font-medium">Grup adı</div>
              <UInput v-model="groupTitle" placeholder="Örn: Frontend Ekibi" class="w-full" />
            </div>

            <div class="space-y-2">
              <div class="font-medium">
                Üyeler
                <span class="text-muted font-normal">({{ activeParticipants.length }})</span>
              </div>

              <div class="flex flex-1 flex-col gap-2 space-y-1 overflow-y-auto">
                <div v-for="u in activeParticipants" :key="u.auth_user_id" class="flex items-center gap-3">
                  <UiAvatar :path="u.avatar_path" :name="fullName(u)" />

                  <div class="min-w-0">
                    <div class="truncate font-medium">
                      {{ fullName(u) }}
                      <span v-if="u.auth_user_id === meId" class="text-muted font-normal"> (sen) </span>
                    </div>

                    <div class="text-muted truncate text-xs">
                      {{ u.description }}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="mt-5 flex gap-2">
            <UButton class="cursor-pointer rounded-full" label="Çık" color="neutral" variant="subtle" @click="leaveGroup" />

            <UButton class="w-full cursor-pointer justify-center rounded-full" label="Kaydet" color="neutral" variant="solid" :disabled="!groupTitle.trim()" @click="renameGroup" />
          </div>

          <UButton class="mt-2 cursor-pointer justify-center rounded-full" label="Grubu Sil" color="error" variant="ghost" @click="deleteGroup" />
        </div>
      </template>
    </UModal>
  </section>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 140ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.scale-enter-active,
.scale-leave-active {
  transition:
    transform 150ms ease,
    opacity 150ms ease;
}

.scale-enter-from,
.scale-leave-to {
  transform: scale(0.96);
  opacity: 0;
}

.step-enter-active,
.step-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.step-enter-from,
.step-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

.list-move,
.list-enter-active,
.list-leave-active {
  transition:
    transform 160ms ease,
    opacity 160ms ease;
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

.list-leave-active {
  position: absolute;
  width: 100%;
}
</style>
