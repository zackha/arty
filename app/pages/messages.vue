<script setup lang="ts">
useSeoMeta({ title: "Mesajlar" });

type ThreadType = "dm" | "group";

type Thread = {
  id: string;
  type: ThreadType;
  title: string | null;
  display_title?: string;
  last_message_at: string | null;
  last_message_body?: string;
  created_at: string;
  unread?: number;
};

type Msg = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  pending?: boolean;
};

type OrgUser = {
  auth_user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: "manager" | "staff";
  avatar_path: string | null;
};

type Participant = {
  auth_user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  avatar_path: string | null;
};

type DraftUser = Pick<OrgUser, "auth_user_id" | "first_name" | "last_name" | "email" | "role" | "avatar_path">;

type Draft = {
  type: ThreadType;
  title: string; // group title optional (trim)
  participantIds: string[];
  users: DraftUser[];
};

// -------------------- deps --------------------
const supabase = useSupabaseClient();
const { data: me } = await useFetch("/api/me");

const meId = computed(() => me.value?.auth_user_id || "");
const orgId = computed(() => me.value?.org_id || "");

// -------------------- UI / DOM --------------------
const q = ref(""); // search threads
const input = ref(""); // composer
const listEl = ref<HTMLElement | null>(null);

const nextPaint = () => nextTick();
const scrollToBottom = async () => {
  await nextPaint();
  const el = listEl.value;
  if (!el) return;
  el.scrollTop = el.scrollHeight;
};

// -------------------- Threads --------------------
const threads = ref<Thread[]>([]);
const threadsLoading = ref(false);

const activeId = ref("");
const activeThread = computed(() => threads.value.find((t) => t.id === activeId.value) ?? null);

// Draft: thread only created when first message is sent
const draft = ref<Draft | null>(null);

const fetchThreads = async () => {
  threadsLoading.value = true;
  try {
    const data = await $fetch<Thread[]>("/api/chat/threads");
    threads.value = Array.isArray(data) ? data : [];
  } finally {
    threadsLoading.value = false;
  }
};

// “soft refresh” debounce (edge cases: unknown thread, membership changed)
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
const refreshThreadsSoon = () => {
  if (refreshTimer) return;
  refreshTimer = setTimeout(async () => {
    refreshTimer = null;
    await fetchThreads();
  }, 250);
};

// Local fast patch for list, WhatsApp-like behavior (move to top, unread)
const touchThread = (threadId: string, body: string, at: string) => {
  const idx = threads.value.findIndex((t) => t.id === threadId);
  if (idx === -1) return refreshThreadsSoon();

  const t = threads.value[idx];
  if (!t) return refreshThreadsSoon();

  t.last_message_at = at;
  t.last_message_body = body;

  if (activeId.value === threadId) t.unread = 0;
  else t.unread = (t.unread || 0) + 1;

  threads.value = [t, ...threads.value.filter((x) => x.id !== threadId)];
};

const filteredThreads = computed(() => {
  const needle = q.value.trim().toLowerCase();
  if (!needle) return threads.value;
  return threads.value.filter((t) => {
    const title = (t.display_title || t.title || "").toLowerCase();
    const preview = (t.last_message_body || "").toLowerCase();
    return `${title} ${preview} ${t.type}`.includes(needle);
  });
});

// -------------------- Messages --------------------
const messages = ref<Msg[]>([]);
const messagesLoading = ref(false);

const markRead = async (threadId: string) => {
  if (!threadId) return;
  await $fetch(`/api/chat/threads/${threadId}/read`, { method: "POST" }).catch(() => {});
  const t = threads.value.find((x) => x.id === threadId);
  if (t) t.unread = 0;
};

const fetchMessages = async (threadId: string) => {
  if (!threadId) return;
  messagesLoading.value = true;
  try {
    const data = await $fetch<Msg[]>(`/api/chat/threads/${threadId}/messages`);
    messages.value = Array.isArray(data) ? data : [];
  } finally {
    messagesLoading.value = false;
  }
  await scrollToBottom();
  await markRead(threadId);
};

// --- Day separators (WhatsApp-like) ---
const pad2 = (n: number) => String(n).padStart(2, "0");

const dayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; // YYYY-MM-DD
};

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();

  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const diffDays = Math.round((a - b) / 86400000);

  if (diffDays === 0) return "Bugün";
  if (diffDays === -1) return "Dün";

  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    weekday: "long",
  });
};

type TimelineItem = { kind: "day"; key: string; label: string } | { kind: "msg"; key: string; msg: Msg };

const timeline = computed<TimelineItem[]>(() => {
  const out: TimelineItem[] = [];
  let lastDay = "";

  for (const m of messages.value) {
    const k = dayKey(m.created_at);
    if (k !== lastDay) {
      lastDay = k;
      out.push({ kind: "day", key: `day:${k}`, label: dayLabel(m.created_at) });
    }
    out.push({ kind: "msg", key: `msg:${m.id}`, msg: m });
  }

  return out;
});

// -------------------- Participants / Header helpers --------------------
const participants = ref<Participant[]>([]);

const fetchParticipants = async (threadId: string) => {
  if (!threadId) return;
  try {
    const data = await $fetch<Participant[]>(`/api/chat/threads/${threadId}/participants`);
    participants.value = Array.isArray(data) ? data : [];
  } catch {
    participants.value = [];
  }
};

const nameOf = (userId: string) => {
  const u = participants.value.find((x) => x.auth_user_id === userId);
  if (!u) return "Birisi";
  const full = `${u.first_name} ${u.last_name}`.trim();
  return full || "Birisi";
};

// Draft header helpers
const draftDmUser = computed(() => (draft.value?.type === "dm" ? (draft.value.users[0] ?? null) : null));
const draftGroupInfo = computed(() => {
  if (draft.value?.type !== "group") return null;
  const title = (draft.value.title || "Grup").trim() || "Grup";
  const members = draft.value.users.length + 1; // +1 = you
  const preview = draft.value.users
    .slice(0, 3)
    .map((u) => `${u.first_name} ${u.last_name}`.trim())
    .join(", ");
  const more = Math.max(draft.value.users.length - 3, 0);
  return { title, members, preview, more };
});

// -------------------- Active selection --------------------
const resetRightPane = () => {
  participants.value = [];
  messages.value = [];
  input.value = "";
};

const setActive = async (id: string) => {
  if (!id) return;
  draft.value = null;
  activeId.value = id;
  await fetchParticipants(id);
  await fetchMessages(id);
};

// Create thread only when first message is sent
const ensureThread = async () => {
  if (activeId.value) return activeId.value;
  if (!draft.value) throw new Error("No draft/thread selected");

  const res = await $fetch<{ id: string }>("/api/chat/threads", {
    method: "POST",
    body: {
      type: draft.value.type,
      participantIds: draft.value.participantIds,
      ...(draft.value.type === "group" ? { title: draft.value.title } : {}),
    },
  });

  draft.value = null;
  await fetchThreads();

  activeId.value = res.id;
  await fetchParticipants(res.id);

  return res.id;
};

// -------------------- Send (optimistic) --------------------
const send = async () => {
  const text = input.value.trim();
  if (!text || !meId.value) return;

  input.value = "";

  const threadId = await ensureThread();

  const optimistic: Msg = {
    id: crypto.randomUUID(),
    author_id: meId.value,
    body: text,
    created_at: new Date().toISOString(),
    pending: true,
  };

  messages.value.push(optimistic);
  await scrollToBottom();
  touchThread(threadId, optimistic.body, optimistic.created_at);

  try {
    const real = await $fetch<Msg>(`/api/chat/threads/${threadId}/messages`, {
      method: "POST",
      body: { body: text },
    });

    const i = messages.value.findIndex((m) => m.id === optimistic.id);
    if (i !== -1) messages.value[i] = real;

    await markRead(threadId);
  } catch (e) {
    // rollback
    messages.value = messages.value.filter((m) => m.id !== optimistic.id);
    input.value = text;
    throw e;
  }
};

// -------------------- Delete message / thread --------------------
const deleteMessage = async (id: string) => {
  const m = messages.value.find((x) => x.id === id);
  if (!m || m.pending) return;

  const backup = messages.value.slice();
  messages.value = messages.value.filter((x) => x.id !== id);

  try {
    await $fetch(`/api/chat/messages/${id}/delete`, { method: "POST" });
  } catch {
    messages.value = backup;
  }
};

const deleteThread = async (threadId: string) => {
  const t = threads.value.find((x) => x.id === threadId);
  if (!t || t.type !== "dm") return;

  const backup = threads.value.slice();
  threads.value = threads.value.filter((x) => x.id !== threadId);

  if (activeId.value === threadId) {
    activeId.value = "";
    resetRightPane();
  }

  try {
    await $fetch(`/api/chat/threads/${threadId}`, { method: "DELETE" });
  } catch {
    threads.value = backup;
  }
};

// -------------------- New chat (draft) --------------------
const showNewChat = ref(false);
const newType = ref<ThreadType>("dm");
const newTitle = ref("");
const newChatQuery = ref("");
const selectedIds = ref<string[]>([]);

const orgUsers = ref<OrgUser[]>([]);
const orgUsersLoading = ref(false);

const fetchOrgUsers = async () => {
  orgUsersLoading.value = true;
  try {
    const data = await $fetch<OrgUser[]>("/api/org/users");
    orgUsers.value = Array.isArray(data) ? data : [];
  } finally {
    orgUsersLoading.value = false;
  }
};

watch(
  () => showNewChat.value,
  async (open) => {
    if (!open) return;
    await fetchOrgUsers();
    newType.value = "dm";
    newTitle.value = "";
    newChatQuery.value = "";
    selectedIds.value = [];
  },
);

const toggleUser = (id: string) => {
  if (selectedIds.value.includes(id)) {
    selectedIds.value = selectedIds.value.filter((x) => x !== id);
    return;
  }
  selectedIds.value = newType.value === "dm" ? [id] : [...selectedIds.value, id];
};

const filteredOrgUsers = computed(() => {
  const needle = newChatQuery.value.trim().toLowerCase();
  if (!needle) return orgUsers.value;
  return orgUsers.value.filter((u) => `${u.first_name} ${u.last_name} ${u.email}`.toLowerCase().includes(needle));
});

const createDraft = () => {
  const users: DraftUser[] = orgUsers.value
    .filter((u) => selectedIds.value.includes(u.auth_user_id))
    .map((u) => ({
      auth_user_id: u.auth_user_id,
      first_name: u.first_name,
      last_name: u.last_name,
      email: u.email,
      role: u.role,
      avatar_path: u.avatar_path,
    }));

  draft.value = {
    type: newType.value,
    title: newTitle.value.trim(),
    participantIds: [...selectedIds.value],
    users,
  };

  showNewChat.value = false;
  activeId.value = "";
  resetRightPane();
};

// -------------------- Realtime (Supabase) --------------------
const typingIds = ref<Record<string, number>>({});
const onlineIds = ref<string[]>([]);

const nowMs = () => Date.now();

const cleanupTyping = () => {
  const n = nowMs();
  const next = { ...typingIds.value };
  for (const [uid, exp] of Object.entries(next)) if (exp <= n) delete next[uid];
  typingIds.value = next;
};

const typingText = computed(() => {
  const ids = Object.keys(typingIds.value).filter((id) => id && id !== meId.value);
  if (!ids.length) return "";
  const names = ids.map(nameOf);
  if (names.length === 1) return `${names[0]} yazıyor…`;
  if (names.length === 2) return `${names[0]} ve ${names[1]} yazıyor…`;
  return `${names.slice(0, 2).join(", ")} ve ${names.length - 2} kişi yazıyor…`;
});

const onlineText = computed(() => {
  const others = Math.max(onlineIds.value.length - 1, 0);
  if (!others) return "";
  return others === 1 ? "1 kişi online" : `${others} kişi online`;
});

let listChannel: any = null;
let activeChannel: any = null;

const unsubscribeList = async () => {
  if (!listChannel) return;
  await supabase.removeChannel(listChannel);
  listChannel = null;
};

const unsubscribeActive = async () => {
  if (!activeChannel) return;
  await supabase.removeChannel(activeChannel);
  activeChannel = null;
  onlineIds.value = [];
  typingIds.value = {};
};

// Org list channel: keep sidebar fresh
const subscribeThreadList = () => {
  if (!orgId.value || !meId.value) return;

  listChannel = supabase
    .channel(`chat:list:${orgId.value}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `org_id=eq.${orgId.value}` }, async (payload) => {
      const row = payload.new as any;
      if (!row?.thread_id) return;

      touchThread(row.thread_id, row.body, row.created_at);

      if (row.thread_id === activeId.value) await markRead(row.thread_id);
    })
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_participants", filter: `user_id=eq.${meId.value}` }, () => refreshThreadsSoon())
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_participants", filter: `user_id=eq.${meId.value}` }, () => refreshThreadsSoon())
    .subscribe();
};

// Active thread channel: messages + typing + presence + deletes
const subscribeActiveThread = (threadId: string) => {
  if (!threadId || !meId.value) return;

  activeChannel = supabase
    .channel(`chat:${threadId}`, { config: { presence: { key: meId.value } } })

    .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `thread_id=eq.${threadId}` }, async (payload) => {
      const msg = payload.new as Msg;
      if (!msg?.id) return;

      // ignore duplicates (optimistic replaced or already in list)
      if (messages.value.some((m) => m.id === msg.id)) return;

      if (msg.author_id !== meId.value) {
        messages.value.push(msg);
        await scrollToBottom();
      }

      touchThread(threadId, msg.body, msg.created_at);
      await markRead(threadId);
    })

    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_messages", filter: `thread_id=eq.${threadId}` }, (payload) => {
      const row = payload.new as any;
      if (!row?.deleted_at) return;
      messages.value = messages.value.filter((m) => m.id !== row.id);
    })

    .on("broadcast", { event: "typing" }, (payload) => {
      const from = payload?.payload?.user_id as string | undefined;
      if (!from || from === meId.value) return;
      typingIds.value = { ...typingIds.value, [from]: nowMs() + 2000 };
    })

    .on("presence", { event: "sync" }, () => {
      const state = activeChannel.presenceState() as Record<string, any[]>;
      onlineIds.value = Object.keys(state);
    })

    .subscribe(async (status: string) => {
      if (status !== "SUBSCRIBED") return;
      await activeChannel.track({ at: new Date().toISOString() });
    });
};

watch(
  () => activeId.value,
  async (id, prev) => {
    if (prev) await unsubscribeActive();
    if (!id) return;
    subscribeActiveThread(id);
  },
);

// typing broadcast (throttle)
let lastTypingSentAt = 0;
watch(
  () => input.value,
  async (val) => {
    if (!activeChannel) return;
    if (!val?.trim()) return;

    const t = nowMs();
    if (t - lastTypingSentAt < 450) return;
    lastTypingSentAt = t;

    await activeChannel.send({
      type: "broadcast",
      event: "typing",
      payload: { user_id: meId.value },
    });
  },
);

// -------------------- Group settings (for Nuxt UI modal usage) --------------------
const groupOpen = ref(false);
const groupTitle = ref("");
const groupBusy = ref(false);

watch(
  () => activeThread.value?.id,
  () => {
    groupTitle.value = (activeThread.value?.title || activeThread.value?.display_title || "").trim();
  },
  { immediate: true },
);

const openGroup = () => {
  if (activeThread.value?.type !== "group") return;
  groupTitle.value = (activeThread.value.title || activeThread.value.display_title || "").trim();
  groupOpen.value = true;
};

const renameGroup = async () => {
  const t = activeThread.value;
  const title = groupTitle.value.trim();
  if (!t || t.type !== "group" || !title) return;

  groupBusy.value = true;
  try {
    const updated = await $fetch<{ id: string; title: string }>(`/api/chat/threads/${t.id}`, {
      method: "PATCH",
      body: { title },
    });

    const local = threads.value.find((x) => x.id === updated.id);
    if (local) local.title = updated.title;

    groupOpen.value = false;
    await fetchThreads();
  } finally {
    groupBusy.value = false;
  }
};

const leaveGroup = async () => {
  const t = activeThread.value;
  if (!t || t.type !== "group") return;

  groupBusy.value = true;
  try {
    await $fetch(`/api/chat/threads/${t.id}/leave`, { method: "POST" });

    threads.value = threads.value.filter((x) => x.id !== t.id);
    groupOpen.value = false;

    if (activeId.value === t.id) {
      activeId.value = "";
      resetRightPane();
    }
  } finally {
    groupBusy.value = false;
  }
};

const deleteGroup = async () => {
  const t = activeThread.value;
  if (!t || t.type !== "group") return;

  groupBusy.value = true;
  try {
    await $fetch(`/api/chat/threads/${t.id}`, { method: "DELETE" });

    threads.value = threads.value.filter((x) => x.id !== t.id);
    groupOpen.value = false;

    if (activeId.value === t.id) {
      activeId.value = "";
      resetRightPane();
    }
  } finally {
    groupBusy.value = false;
  }
};

// -------------------- Lifecycle --------------------
let typingTimer: ReturnType<typeof setInterval> | null = null;

onMounted(async () => {
  typingTimer = setInterval(cleanupTyping, 700);

  await fetchThreads();
  subscribeThreadList();

  const first = threads.value[0]?.id;
  if (first) await setActive(first);
});

onBeforeUnmount(async () => {
  if (typingTimer) clearInterval(typingTimer);
  await unsubscribeActive();
  await unsubscribeList();
});
</script>
<template>
  <section class="flex h-full min-h-0">
    <!-- LEFT: Chats (WhatsApp-like list) -->
    <aside class="w-90 shrink-0 min-h-0 flex flex-col border-r border-black/10">
      <!-- Top -->
      <div class="p-2 border-b border-black/10 flex items-center gap-2">
        <input v-model="q" placeholder="Sohbet ara…" class="flex-1 w-full rounded-lg border border-black/10 px-3 py-2 outline-none transition focus:border-black/20" />

        <button type="button" class="rounded-lg border border-black/10 px-3 py-2 hover:bg-black/5 transition" @click="showNewChat = true" aria-label="Yeni sohbet">+</button>
      </div>

      <!-- List -->
      <div class="flex-1 min-h-0 overflow-auto">
        <Transition name="fade">
          <div v-if="threadsLoading" class="p-3">Yükleniyor…</div>
        </Transition>

        <TransitionGroup name="list" tag="div">
          <button
            v-for="t in filteredThreads"
            :key="t.id"
            type="button"
            class="w-full text-left px-3 py-2 border-b border-black/10 hover:bg-black/5 transition"
            :class="t.id === activeId ? 'bg-black/5' : 'bg-transparent'"
            @click="setActive(t.id)"
          >
            <div class="flex items-center gap-3">
              <!-- Avatar placeholder (ultra minimal) -->
              <div class="h-10 w-10 rounded-full border border-black/10 bg-black/5 shrink-0" />

              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-2">
                  <div class="truncate font-medium">
                    {{ t.display_title || t.title || (t.type === "dm" ? "DM" : "Grup") }}
                  </div>

                  <div class="shrink-0 text-[11px]">
                    {{ t.last_message_at ? new Date(t.last_message_at).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : "" }}
                  </div>
                </div>

                <div class="mt-0.5 flex items-center justify-between gap-2">
                  <div class="truncate">
                    {{ t.last_message_body || (t.type === "dm" ? "DM" : "Grup") }}
                  </div>

                  <div class="shrink-0 flex items-center gap-2">
                    <Transition name="scale">
                      <div v-if="(t.unread || 0) > 0" class="min-w-6 h-5 px-2 rounded-full border border-black/10 bg-black/5 text-[11px] flex items-center justify-center">
                        {{ t.unread }}
                      </div>
                    </Transition>

                    <Transition name="fade">
                      <button v-if="t.type === 'dm'" type="button" class="text-[11px] text-gray-400 hover:text-gray-700 transition" @click.stop="deleteThread(t.id)">sil</button>
                    </Transition>
                  </div>
                </div>
              </div>
            </div>
          </button>
        </TransitionGroup>

        <Transition name="fade">
          <div v-if="!threadsLoading && filteredThreads.length === 0" class="p-3">Sohbet yok</div>
        </Transition>
      </div>
    </aside>

    <!-- RIGHT: Chat -->
    <main class="flex-1 min-w-0 min-h-0 flex flex-col">
      <!-- Header -->
      <div class="px-3 py-2 border-b border-black/10 flex items-center justify-between gap-3">
        <div class="min-w-0 flex items-center gap-3">
          <div class="h-9 w-9 rounded-full border border-black/10 bg-black/5 shrink-0" />

          <div class="min-w-0">
            <!-- Title -->
            <div class="truncate font-medium">
              <!-- Draft -->
              <template v-if="!activeId && draft">
                <template v-if="draft.type === 'dm'">
                  {{ draftDmUser ? (draftDmUser.first_name + " " + draftDmUser.last_name).trim() : "DM" }}
                </template>
                <template v-else>
                  {{ draftGroupInfo?.title || "Grup" }}
                </template>
              </template>

              <!-- Active -->
              <template v-else>
                {{ activeThread?.display_title || activeThread?.title || (activeThread?.type === "dm" ? "DM" : activeThread?.type === "group" ? "Grup" : "Sohbet") }}
              </template>
            </div>

            <!-- Subtitle -->
            <div class="truncate">
              <template v-if="!activeId && draft">
                <template v-if="draft.type === 'dm'">
                  <span v-if="draftDmUser">
                    {{ draftDmUser.email }}
                    <span class="text-gray-300"> · </span>
                    {{ draftDmUser.role }}
                  </span>
                  <span v-else>—</span>
                  <span class="text-gray-300"> · </span>
                  <span>Taslak (ilk mesajla açılır)</span>
                </template>

                <template v-else>
                  <span>{{ draftGroupInfo?.members || 0 }} üye</span>
                  <span class="text-gray-300"> · </span>
                  <span>{{ draftGroupInfo?.preview || "" }}</span>
                  <span v-if="(draftGroupInfo?.more || 0) > 0"> ve {{ draftGroupInfo?.more }} kişi</span>
                  <span class="text-gray-300"> · </span>
                  <span>Taslak (ilk mesajla açılır)</span>
                </template>
              </template>

              <template v-else>
                <span v-if="activeId">{{ activeThread?.type || "" }}</span>

                <Transition name="fade">
                  <span v-if="onlineText" class="ml-1"> · {{ onlineText }}</span>
                </Transition>

                <Transition name="fade">
                  <span v-if="typingText" class="ml-1"> · {{ typingText }}</span>
                </Transition>
              </template>
            </div>
          </div>
        </div>

        <div class="shrink-0 flex items-center gap-2">
          <Transition name="fade">
            <div v-if="messagesLoading" class="">Yükleniyor…</div>
          </Transition>

          <UButton v-if="activeThread?.type === 'group'" icon="i-lucide-settings" color="neutral" variant="subtle" size="sm" @click="openGroup" />
        </div>
      </div>

      <!-- Messages -->
      <div ref="listEl" class="flex-1 min-h-0 overflow-auto px-3 py-4">
        <Transition name="fade">
          <div v-if="!activeId && !draft" class="">Soldan bir sohbet seç veya <span class="font-medium">+</span> ile yeni sohbet başlat.</div>
        </Transition>

        <Transition name="fade">
          <div v-if="(activeId || draft) && !messagesLoading && messages.length === 0" class="">Henüz mesaj yok. İlk mesajı yaz.</div>
        </Transition>

        <TransitionGroup name="msg" tag="div" class="space-y-2">
          <template v-for="it in timeline" :key="it.key">
            <!-- Day separator -->
            <div v-if="it.kind === 'day'" class="flex justify-center py-2">
              <div class="text-[11px] px-3 py-1 rounded-full border border-black/10 bg-black/5 text-gray-600">
                {{ it.label }}
              </div>
            </div>

            <!-- Message -->
            <div v-else class="flex" :class="it.msg.author_id === me?.auth_user_id ? 'justify-end' : 'justify-start'">
              <div class="max-w-[78%] rounded-2xl border border-black/10 px-3 py-2" :class="it.msg.author_id === me?.auth_user_id ? 'bg-black/5' : 'bg-white'">
                <div class="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">
                  {{ it.msg.body }}
                </div>

                <div class="mt-1 flex items-center justify-end gap-2 text-[10px] text-gray-500">
                  <span>
                    {{ new Date(it.msg.created_at).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) }}
                    <Transition name="fade">
                      <span v-if="it.msg.pending" class="text-gray-400"> · gönderiliyor…</span>
                    </Transition>
                  </span>

                  <Transition name="fade">
                    <button
                      v-if="it.msg.author_id === me?.auth_user_id && !it.msg.pending"
                      type="button"
                      class="text-[10px] text-gray-400 hover:text-gray-700 transition"
                      @click="deleteMessage(it.msg.id)"
                    >
                      sil
                    </button>
                  </Transition>
                </div>
              </div>
            </div>
          </template>
        </TransitionGroup>
      </div>

      <!-- Composer (WhatsApp-like) -->
      <form class="border-t border-black/10 px-2 py-2" @submit.prevent="send">
        <div class="flex items-end gap-2">
          <div class="flex-1 rounded-2xl border border-black/10 px-3 py-2 transition focus-within:border-black/20">
            <textarea
              v-model="input"
              rows="1"
              :placeholder="draft ? 'İlk mesajı yaz…' : activeId ? 'Mesaj yaz…' : 'Önce sohbet seç…'"
              class="w-full resize-none bg-transparent leading-relaxed outline-none"
              :disabled="!activeId && !draft"
            />
          </div>

          <button
            type="submit"
            class="rounded-2xl border border-black/10 bg-black/5 px-4 py-2 hover:bg-black/10 transition disabled:opacity-50"
            :disabled="(!activeId && !draft) || !input.trim()"
          >
            Gönder
          </button>
        </div>

        <Transition name="fade">
          <div v-if="draft" class="mt-1 px-1 text-[10px]">Bu sohbet karşı tarafta, ilk mesajı gönderince görünür.</div>
        </Transition>
      </form>

      <!-- NEW CHAT overlay (WhatsApp-like) -->
      <Transition name="overlay">
        <div v-if="showNewChat" class="fixed inset-0 bg-black/25 p-3 flex items-start justify-center">
          <div class="w-full max-w-xl rounded-2xl border border-black/10 overflow-hidden">
            <div class="flex items-center justify-between border-b border-black/10 p-3">
              <div class="font-medium">Yeni sohbet</div>
              <button type="button" class="rounded-lg p-2 hover:bg-black/5 transition" @click="showNewChat = false" aria-label="Kapat">✕</button>
            </div>

            <div class="p-3 space-y-3">
              <div class="flex gap-2">
                <select v-model="newType" class="w-32 rounded-lg border border-black/10 px-3 py-2 outline-none">
                  <option value="dm">DM</option>
                  <option value="group">Grup</option>
                </select>

                <Transition name="fade">
                  <input
                    v-if="newType === 'group'"
                    v-model="newTitle"
                    placeholder="Grup adı (opsiyonel)"
                    class="flex-1 rounded-lg border border-black/10 px-3 py-2 outline-none transition focus:border-black/20"
                  />
                </Transition>
              </div>

              <input v-model="newChatQuery" placeholder="Kullanıcı ara…" class="w-full rounded-lg border border-black/10 px-3 py-2 outline-none transition focus:border-black/20" />

              <div class="rounded-2xl border border-black/10 max-h-[55vh] overflow-auto">
                <Transition name="fade">
                  <div v-if="orgUsersLoading" class="p-3">Yükleniyor…</div>
                </Transition>

                <TransitionGroup name="list" tag="div">
                  <button
                    v-for="u in filteredOrgUsers"
                    :key="u.auth_user_id"
                    type="button"
                    class="w-full border-b border-black/10 p-3 text-left hover:bg-black/5 transition"
                    :class="selectedIds.includes(u.auth_user_id) ? 'bg-black/5' : 'bg-transparent'"
                    @click="toggleUser(u.auth_user_id)"
                  >
                    <div class="flex items-center gap-3">
                      <div class="h-9 w-9 rounded-full border border-black/10 bg-black/5 shrink-0" />
                      <div class="min-w-0 flex-1">
                        <div class="truncate font-medium">{{ (u.first_name + " " + u.last_name).trim() }}</div>
                        <div class="truncate">{{ u.email }}</div>
                      </div>
                    </div>
                  </button>
                </TransitionGroup>

                <Transition name="fade">
                  <div v-if="!orgUsersLoading && filteredOrgUsers.length === 0" class="p-3">Kullanıcı yok</div>
                </Transition>
              </div>

              <div class="flex items-center justify-between">
                <div class="">
                  Seçilen: {{ selectedIds.length }}
                  <span v-if="newType === 'dm'">(DM: 1)</span>
                  <span v-else>(Grup: 2+)</span>
                </div>

                <button
                  type="button"
                  class="rounded-2xl border border-black/10 bg-black/5 px-4 py-2 hover:bg-black/10 transition disabled:opacity-50"
                  :disabled="newType === 'dm' ? selectedIds.length !== 1 : selectedIds.length < 2"
                  @click="createDraft"
                >
                  Devam
                </button>
              </div>

              <button type="button" class="w-full rounded-2xl border border-black/10 px-4 py-2 hover:bg-black/5 transition" @click="showNewChat = false">Vazgeç</button>
            </div>
          </div>
        </div>
      </Transition>

      <!-- GROUP SETTINGS (Nuxt UI Modal) -->
      <UModal v-model:open="groupOpen" :title="activeThread?.title || 'Grup Ayarları'">
        <template #body>
          <div class="space-y-4">
            <div>
              <div class="mb-1">Grup adı</div>
              <UInput v-model="groupTitle" placeholder="Örn: Frontend Ekibi" />
            </div>

            <div>
              <div class="mb-2">Üyeler ({{ participants.length }})</div>

              <div class="rounded-xl border border-black/10 divide-y divide-black/5 max-h-56 overflow-auto">
                <TransitionGroup name="list" tag="div">
                  <div v-for="u in participants" :key="u.auth_user_id" class="flex items-center justify-between px-3 py-2">
                    <div class="min-w-0">
                      <div class="truncate font-medium">
                        {{ (u.first_name + " " + u.last_name).trim() }}
                        <span v-if="u.auth_user_id === me?.auth_user_id" class="text-gray-400"> (sen) </span>
                      </div>
                      <div class="truncate">{{ u.email }}</div>
                    </div>
                  </div>
                </TransitionGroup>
              </div>
            </div>
          </div>
        </template>

        <template #footer>
          <div class="flex items-center justify-between gap-2 w-full">
            <div class="flex gap-2">
              <UButton label="Kaydet" color="neutral" variant="solid" :loading="groupBusy" :disabled="!groupTitle.trim()" @click="renameGroup" />
              <UButton label="Çık" color="neutral" variant="subtle" :loading="groupBusy" @click="leaveGroup" />
            </div>

            <UButton label="Grubu Sil" color="error" variant="subtle" :loading="groupBusy" @click="deleteGroup" />
          </div>
        </template>
      </UModal>
    </main>
  </section>
</template>

<style scoped>
/* Ultra clean, fast, smooth */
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

.overlay-enter-active,
.overlay-leave-active {
  transition: opacity 160ms ease;
}
.overlay-enter-from,
.overlay-leave-to {
  opacity: 0;
}

/* Lists */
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

/* Messages */
.msg-move,
.msg-enter-active,
.msg-leave-active {
  transition:
    transform 160ms ease,
    opacity 160ms ease;
}
.msg-enter-from,
.msg-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
