<script setup lang="ts">
useSeoMeta({ title: "Mesajlar" });

type ThreadType = "dm" | "group";

type Person = {
  auth_user_id: string;
  first_name: string;
  last_name: string;
  description: string;
  avatar_path: string | null;
};

type Thread = {
  id: string;
  type: ThreadType;
  title: string | null;
  display_title?: string | null;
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

type OrgUser = Person;
type Participant = Person;

type DraftUser = Pick<Person, "auth_user_id" | "first_name" | "last_name" | "description" | "avatar_path">;

type Draft = {
  type: ThreadType;
  title: string; // group title optional (trim)
  participantIds: string[];
  users: DraftUser[];
};

// -------------------- deps --------------------
const supabase = useSupabaseClient();
const { me, users: workspaceUsers, ensure } = useWorkspaceState();
await ensure();

const meId = computed(() => me.value?.auth_user_id || "");
const orgId = computed(() => me.value?.org_id || "");

const asArray = <T,>(data: unknown) => (Array.isArray(data) ? (data as T[]) : []);
const fullName = (u?: Pick<Person, "first_name" | "last_name"> | null) => `${u?.first_name ?? ""} ${u?.last_name ?? ""}`.trim();
const formatHm = (iso?: string | null) => (iso ? new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : "");

const avatarUrl = (p?: string | null) => {
  if (!p) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(p).data.publicUrl;
};

// -------------------- UI / DOM --------------------
const q = ref(""); // search threads
const input = ref(""); // composer
const listEl = ref<HTMLElement | null>(null);

const scrollToBottom = async () => {
  await nextTick();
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

const hydrateThreadParticipants = async (items: Thread[]) => {
  const ids = items.map((t) => t.id).filter(Boolean);
  await Promise.all(
    ids.map(async (id) => {
      if (threadParticipants.value[id]) return;
      try {
        const data = await $fetch<Participant[]>(`/api/chat/threads/${id}/participants`);
        threadParticipants.value = { ...threadParticipants.value, [id]: Array.isArray(data) ? data : [] };
      } catch {
        threadParticipants.value = { ...threadParticipants.value, [id]: [] };
      }
    }),
  );
};

const fetchThreads = async () => {
  threadsLoading.value = true;
  try {
    const data = await $fetch<Thread[]>("/api/chat/threads");
    const incoming = asArray<Thread>(data);
    const prevById = new Map(threads.value.map((t) => [t.id, t] as const));
    threads.value = incoming.map((t) => {
      const prev = prevById.get(t.id);
      const merged =
        !t.last_message_at && prev?.last_message_at
          ? {
              ...t,
              last_message_at: prev.last_message_at,
              last_message_body: prev.last_message_body,
              unread: prev.unread,
            }
          : t;

      if (prev && prev.unread === 0 && prev.last_message_at && merged.last_message_at === prev.last_message_at) {
        return { ...merged, unread: 0 };
      }

      return merged;
    });
    await hydrateThreadParticipants(threads.value);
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
type ThreadMeta = { type: ThreadType; title?: string | null; display_title?: string | null };

const touchThread = (threadId: string, body: string, at: string, meta?: ThreadMeta, isOutgoing = false) => {
  const idx = threads.value.findIndex((t) => t.id === threadId);
  if (idx === -1) {
    if (!meta) return refreshThreadsSoon();
    const unread = isOutgoing || activeId.value === threadId ? 0 : 1;
    const t: Thread = {
      id: threadId,
      type: meta.type,
      title: meta.title ?? null,
      display_title: meta.display_title ?? null,
      last_message_at: at,
      last_message_body: body,
      created_at: at,
      unread,
    };
    threads.value = [t, ...threads.value];
    return;
  }

  const t = threads.value[idx];
  if (!t) return refreshThreadsSoon();

  t.last_message_at = at;
  t.last_message_body = body;

  if (isOutgoing || activeId.value === threadId) t.unread = 0;
  else t.unread = (t.unread || 0) + 1;

  threads.value = [t, ...threads.value.filter((x) => x.id !== threadId)];
};

const filteredThreads = computed(() => {
  const needle = q.value.trim().toLowerCase();
  const list = needle
    ? threads.value.filter((t) => {
        const title = (t.display_title || t.title || "").toLowerCase();
        const preview = (t.last_message_body || "").toLowerCase();
        return `${title} ${preview} ${t.type}`.includes(needle);
      })
    : threads.value.slice();

  return list.sort((a, b) => {
    const at = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
    const bt = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
    return bt - at;
  });
});

// -------------------- Messages --------------------
const messages = ref<Msg[]>([]);
const messagesLoading = ref(false);
const threadParticipants = ref<Record<string, Participant[]>>({});

const setThreadParticipants = (threadId: string, ps: Participant[]) => {
  threadParticipants.value = { ...threadParticipants.value, [threadId]: ps };
};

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
    messages.value = asArray<Msg>(data);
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

const participantsOfThread = (threadId: string) => {
  if (!threadId) return [] as Participant[];
  return threadParticipants.value[threadId] ?? [];
};

const activeParticipants = computed(() => participantsOfThread(activeId.value));

const fetchParticipants = async (threadId: string) => {
  if (!threadId) return;
  try {
    const data = await $fetch<Participant[]>(`/api/chat/threads/${threadId}/participants`);
    setThreadParticipants(threadId, asArray<Participant>(data));
  } catch {
    setThreadParticipants(threadId, []);
  }
};

const nameOf = (userId: string) => {
  const u = activeParticipants.value.find((x) => x.auth_user_id === userId);
  if (!u) return "Birisi";
  return fullName(u) || "Birisi";
};

const avatarPathOf = (userId: string) => {
  const u = activeParticipants.value.find((x) => x.auth_user_id === userId);
  return u?.avatar_path ?? null;
};

const displayName = (p: Participant) => (p.auth_user_id === meId.value ? "Sen" : fullName(p));

const dmOtherOfThread = (threadId: string) => participantsOfThread(threadId).find((p) => p.auth_user_id && p.auth_user_id !== meId.value) ?? null;

const dmAvatarPathOfThread = (threadId: string) => {
  return dmOtherOfThread(threadId)?.avatar_path ?? null;
};

const groupAvatarsOfThread = (threadId: string) => {
  const ps = participantsOfThread(threadId).filter((p) => p.auth_user_id !== meId.value);
  return ps.slice(0, 3);
};

const dmDescriptionOfThread = (threadId: string) => {
  return dmOtherOfThread(threadId)?.description || "";
};

const groupNamesOfThread = (threadId: string) => {
  const ps = participantsOfThread(threadId);
  return ps.map(displayName).filter(Boolean).join(", ");
};

// Draft header helpers
const draftDmUser = computed(() => (draft.value?.type === "dm" ? (draft.value.users[0] ?? null) : null));
const draftGroupInfo = computed(() => {
  if (draft.value?.type !== "group") return null;
  const title = (draft.value.title || "Grup").trim() || "Grup";
  const members = draft.value.users.length + 1; // +1 = you
  const preview = draft.value.users
    .slice(0, 3)
    .map((u) => fullName(u))
    .join(", ");
  const more = Math.max(draft.value.users.length - 3, 0);
  return { title, members, preview, more };
});

const draftGroupNames = computed(() => {
  if (draft.value?.type !== "group") return "";
  const names = draft.value.users.map((u) => fullName(u)).filter(Boolean);
  return [...names, "Sen"].join(", ");
});

const isDraftView = computed(() => !activeId.value && !!draft.value);

const headerTitle = computed(() => {
  if (isDraftView.value && draft.value) {
    if (draft.value.type === "dm") return fullName(draftDmUser.value) || "DM";
    return draftGroupInfo.value?.title || "Grup";
  }

  const t = activeThread.value;
  if (!t) return "Sohbet";
  return t.display_title || t.title || (t.type === "dm" ? "DM" : t.type === "group" ? "Grup" : "Sohbet");
});

const headerSubtitle = computed(() => {
  if (isDraftView.value && draft.value) {
    if (draft.value.type === "dm") return draftDmUser.value?.description || "";
    return draftGroupNames.value;
  }

  const t = activeThread.value;
  if (!t) return "";
  if (t.type === "dm") return dmDescriptionOfThread(t.id);
  if (t.type === "group") return groupNamesOfThread(t.id);
  return "";
});

const headerGroupAvatars = computed(() => {
  if (isDraftView.value && draft.value?.type === "group") return draft.value.users.slice(0, 3);
  if (activeThread.value?.type === "group" && activeThread.value.id) return groupAvatarsOfThread(activeThread.value.id);
  return [] as Array<DraftUser | Participant>;
});

const headerSingleAvatar = computed(() => {
  if (isDraftView.value && draft.value?.type === "dm") {
    return {
      avatar_path: draftDmUser.value?.avatar_path ?? null,
      alt: fullName(draftDmUser.value) || "",
    };
  }

  const id = activeThread.value?.id;
  if (!id) return { avatar_path: null, alt: "" };

  const other = dmOtherOfThread(id);
  return {
    avatar_path: other?.avatar_path ?? null,
    alt: fullName(other) || "",
  };
});

const threadTitle = (t: Thread) => {
  if (t.display_title || t.title) return (t.display_title || t.title) as string;
  if (t.type === "dm") return fullName(dmOtherOfThread(t.id)) || "DM";
  return "Grup";
};

const threadPreview = (t: Thread) => t.last_message_body || (t.type === "dm" ? "DM" : "Grup");

// -------------------- Active selection --------------------
const resetRightPane = () => {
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
  activeId.value = res.id;
  await fetchParticipants(res.id);

  return res.id;
};

// -------------------- Send (optimistic) --------------------
const send = async () => {
  const text = input.value.trim();
  if (!text || !meId.value) return;

  input.value = "";

  const draftMeta = draft.value;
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
  touchThread(threadId, optimistic.body, optimistic.created_at, draftMeta ? { type: draftMeta.type, title: draftMeta.type === "group" ? draftMeta.title : null } : undefined, true);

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

const onComposerKeydown = async (e: KeyboardEvent) => {
  if (e.isComposing) return;
  if (e.key !== "Enter") return;
  if (e.shiftKey) return;
  e.preventDefault();
  if ((!activeId.value && !draft.value) || !input.value.trim()) return;
  await send();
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
    draft.value = null;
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
const newType = computed<ThreadType>(() => (selectedIds.value.length > 1 ? "group" : "dm"));
const newTitle = ref("");
const newChatQuery = ref("");
const selectedIds = ref<string[]>([]);
const newStep = ref<1 | 2>(1);

const orgUsers = computed<OrgUser[]>(() =>
  (workspaceUsers.value || [])
    .filter((u) => u.auth_user_id !== me.value?.auth_user_id)
    .map((u) => ({
      auth_user_id: u.auth_user_id,
      first_name: u.first_name || "",
      last_name: u.last_name || "",
      description: u.description || "",
      avatar_path: u.avatar_path ?? null,
    })),
);

watch(
  () => showNewChat.value,
  async (open) => {
    if (!open) return;
    newTitle.value = "";
    newChatQuery.value = "";
    selectedIds.value = [];
    newStep.value = 1;
  },
);

watch(
  () => selectedIds.value.length,
  (len) => {
    if (newStep.value === 2 && len < 2) newStep.value = 1;
  },
);

const toggleUser = (id: string) => {
  if (selectedIds.value.includes(id)) {
    selectedIds.value = selectedIds.value.filter((x) => x !== id);
    return;
  }
  selectedIds.value = [...selectedIds.value, id];
};

const filteredOrgUsers = computed(() => {
  const needle = newChatQuery.value.trim().toLowerCase();
  if (!needle) return orgUsers.value;
  return orgUsers.value.filter((u) => `${u.first_name} ${u.last_name} ${u.description}`.toLowerCase().includes(needle));
});

const createDraft = () => {
  const users: DraftUser[] = orgUsers.value
    .filter((u) => selectedIds.value.includes(u.auth_user_id))
    .map((u) => ({
      auth_user_id: u.auth_user_id,
      first_name: u.first_name,
      last_name: u.last_name,
      description: u.description,
      avatar_path: u.avatar_path,
    }));

  const type = newType.value;
  draft.value = {
    type,
    title: type === "group" ? newTitle.value.trim() : "",
    participantIds: [...selectedIds.value],
    users,
  };

  showNewChat.value = false;
  activeId.value = "";
  resetRightPane();
};

const continueNewChat = () => {
  if (newType.value === "group") {
    newStep.value = 2;
    return;
  }
  createDraft();
};

// -------------------- Realtime (Supabase) --------------------
const typingIds = ref<Record<string, number>>({});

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

      const outgoing = row.author_id === meId.value;
      touchThread(row.thread_id, row.body, row.created_at, undefined, outgoing);

      if (row.thread_id === activeId.value) await markRead(row.thread_id);
    })
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_participants", filter: `user_id=eq.${meId.value}` }, () => refreshThreadsSoon())
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_participants", filter: `user_id=eq.${meId.value}` }, () => refreshThreadsSoon())
    .subscribe();
};

// Active thread channel: messages + typing + presence + deletes
const subscribeActiveThread = (threadId: string) => {
  if (!threadId || !meId.value) return;

  typingIds.value = {};

  activeChannel = supabase
    .channel(`chat:${threadId}`)

    .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `thread_id=eq.${threadId}` }, async (payload) => {
      const msg = payload.new as Msg;
      if (!msg?.id) return;

      // ignore duplicates (optimistic replaced or already in list)
      if (messages.value.some((m) => m.id === msg.id)) return;

      if (msg.author_id !== meId.value) {
        messages.value.push(msg);
        await scrollToBottom();
      }

      touchThread(threadId, msg.body, msg.created_at, undefined, msg.author_id === meId.value);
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

    .subscribe();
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
    <aside class="w-90 shrink-0 min-h-0 flex flex-col border-r border-l border-black/10">
      <div class="p-2 border-b border-black/10 flex items-center gap-2">
        <input v-model="q" placeholder="Sohbet ara…" class="flex-1 w-full rounded-lg border border-black/10 px-3 py-2 outline-none" />
        <button type="button" class="rounded-lg border border-black/10 px-3 py-2" @click="showNewChat = true" aria-label="Yeni sohbet">+</button>
      </div>

      <div class="flex-1 min-h-0 overflow-auto">
        <TransitionGroup name="list" tag="div">
          <button
            v-for="t in filteredThreads"
            :key="t.id"
            type="button"
            class="group relative w-full text-left px-3 py-2 border-b border-black/10"
            :class="t.id === activeId ? 'bg-black/5' : 'bg-transparent'"
            @click="setActive(t.id)"
          >
            <div class="flex items-center gap-3">
              <UAvatarGroup v-if="t.type === 'group'" size="sm" class="shrink-0">
                <UAvatar v-for="u in groupAvatarsOfThread(t.id)" :key="u.auth_user_id" :src="avatarUrl(u.avatar_path)" :alt="(u.first_name + ' ' + u.last_name).trim()" />
              </UAvatarGroup>
              <UAvatar v-else :src="avatarUrl(dmAvatarPathOfThread(t.id))" :alt="fullName(dmOtherOfThread(t.id)) || 'DM'" size="sm" class="shrink-0" />

              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-2">
                  <div class="truncate font-medium">{{ threadTitle(t) }}</div>
                  <div
                    class="shrink-0 text-[11px] transition-transform duration-200"
                    :class="[(t.unread || 0) > 0 ? 'text-green-600' : 'text-gray-500', t.type === 'dm' ? 'group-hover:-translate-x-6' : '']"
                  >
                    {{ formatHm(t.last_message_at) }}
                  </div>
                </div>

                <div class="mt-0.5 flex items-center justify-between gap-2">
                  <div class="truncate">{{ threadPreview(t) }}</div>
                  <Transition name="scale">
                    <UKbd v-if="(t.unread || 0) > 0" class="rounded-full" variant="solid" color="success" size="sm">{{ t.unread }}</UKbd>
                  </Transition>
                </div>
              </div>
            </div>

            <button
              v-if="t.type === 'dm'"
              type="button"
              class="absolute right-2 top-2 text-[11px] text-gray-400 hover:text-gray-700 transition opacity-0 group-hover:opacity-100"
              @click.stop="deleteThread(t.id)"
            >
              sil
            </button>
          </button>
        </TransitionGroup>
      </div>
    </aside>

    <!-- RIGHT: Chat -->
    <main class="flex-1 min-w-0 min-h-0 flex flex-col bg-black/5 bg-[radial-gradient(#00000014_1px,transparent_1px)] bg-size-[12px_12px]">
      <div v-if="!activeId && !draft" class="flex-1 flex items-center justify-center text-gray-400">rA9 Chat</div>

      <template v-else>
        <!-- Header -->
        <header class="px-3 py-2 border-b border-black/10 flex items-center justify-between gap-3 bg-[#e6e6e6]">
          <div class="min-w-0 flex items-center gap-3">
            <UAvatarGroup v-if="headerGroupAvatars.length" size="sm" class="shrink-0">
              <UAvatar v-for="u in headerGroupAvatars" :key="u.auth_user_id" :src="avatarUrl(u.avatar_path)" :alt="fullName(u)" />
            </UAvatarGroup>
            <UAvatar v-else :src="avatarUrl(headerSingleAvatar.avatar_path)" :alt="headerSingleAvatar.alt" size="sm" class="shrink-0" />

            <div class="min-w-0">
              <div class="truncate font-medium">{{ headerTitle }}</div>
              <div v-if="headerSubtitle" class="truncate">{{ headerSubtitle }}</div>
            </div>
          </div>

          <div class="shrink-0 flex items-center gap-2">
            <Transition name="fade"><div v-if="messagesLoading">Yükleniyor…</div></Transition>
            <UButton v-if="activeThread?.type === 'group'" icon="i-akar-icons-settings-horizontal" color="neutral" variant="link" size="sm" @click="openGroup" />
          </div>
        </header>

        <!-- Messages -->
        <div ref="listEl" class="flex-1 min-h-0 overflow-auto px-3 py-4">
          <div class="space-y-3">
            <template v-for="it in timeline" :key="it.key">
              <!-- Day separator -->
              <div v-if="it.kind === 'day'" class="flex justify-center py-2">
                <div class="text-[11px] px-3 py-1 rounded-full bg-white shadow text-black/70">
                  {{ it.label }}
                </div>
              </div>

              <!-- Message -->
              <div v-else class="flex items-end gap-2" :class="it.msg.author_id === me?.auth_user_id ? 'justify-end' : 'justify-start'">
                <div v-if="activeThread?.type === 'group' && it.msg.author_id !== me?.auth_user_id" class="shrink-0 self-end">
                  <UAvatar :src="avatarUrl(avatarPathOf(it.msg.author_id))" :alt="nameOf(it.msg.author_id)" size="xs" />
                </div>

                <div class="max-w-[78%]">
                  <div
                    class="group relative shadow-sm backdrop-blur-2xl rounded-lg px-3 py-2"
                    :class="it.msg.author_id === me?.auth_user_id ? 'bg-green-200 rounded-br-sm' : 'bg-white rounded-bl-sm'"
                  >
                    <div v-if="activeThread?.type === 'group' && it.msg.author_id !== me?.auth_user_id" class="font-bold text-[11px] text-black/30">
                      ~{{ nameOf(it.msg.author_id) }}
                    </div>
                    <div class="whitespace-pre-wrap wrap-break-word leading-relaxed">
                      {{ it.msg.body }}
                    </div>

                    <div class="mt-1 flex items-center justify-end gap-2 text-[10px] text-gray-500">
                      <NuxtTime :datetime="it.msg.created_at" relative locale="tr" />
                    </div>

                    <button
                      v-if="it.msg.author_id === me?.auth_user_id"
                      type="button"
                      class="absolute right-2 top-2 flex size-5 rounded bg-black/30 items-center justify-center transition opacity-0 group-hover:opacity-100"
                      @click="deleteMessage(it.msg.id)"
                    >
                      <UIcon name="i-akar-icons-trash-can" class="size-2.5 text-white" />
                    </button>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>

        <!-- Typing indicator -->
        <Transition name="fade">
          <span v-if="typingText" class="mx-4">{{ typingText }}</span>
        </Transition>

        <!-- Composer (WhatsApp-like) -->
        <form @submit.prevent="send" class="flex items-end gap-2 p-3">
          <UTextarea
            v-model="input"
            autoresize
            :rows="1"
            :placeholder="draft ? 'İlk mesajı yaz…' : 'Mesaj yaz…'"
            class="w-full"
            :disabled="!activeId && !draft"
            @keydown="onComposerKeydown"
          />

          <button
            type="submit"
            class="rounded-full flex items-center justify-center bg-green-300 w-8 h-8 hover:bg-green-400 transition disabled:opacity-20"
            :disabled="(!activeId && !draft) || !input.trim()"
          >
            <UIcon name="i-akar-icons-send" class="size-3 ml-0.5 text-black" />
          </button>
        </form>
      </template>
      <!-- NEW CHAT (Nuxt UI Modal) -->
      <UModal v-model:open="showNewChat">
        <template #body>
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <div class="text-xs text-black/40">{{ newStep }}/2</div>
            </div>

            <Transition name="step" mode="out-in">
              <div v-if="newStep === 1" key="step-1">
                <UInput v-model="newChatQuery" placeholder="Kullanıcı ara…" icon="i-akar-icons-search" />

                <div class="rounded-xl border border-black/10 max-h-[55vh] overflow-auto">
                  <Transition name="fade">
                    <div v-if="filteredOrgUsers.length === 0" class="p-3 text-black/60">Yükleniyor…</div>
                  </Transition>

                  <TransitionGroup name="list" tag="div">
                    <button
                      v-for="u in filteredOrgUsers"
                      :key="u.auth_user_id"
                      type="button"
                      class="w-full p-3 text-left transition border-b border-black/10 last:border-0"
                      :class="selectedIds.includes(u.auth_user_id) ? 'bg-black/5' : 'hover:bg-black/5'"
                      @click="toggleUser(u.auth_user_id)"
                    >
                      <div class="flex items-center gap-3">
                        <UAvatar :src="avatarUrl(u.avatar_path)" :alt="(u.first_name + ' ' + u.last_name).trim()" size="sm" class="shrink-0" />
                        <div class="min-w-0 flex-1">
                          <div class="truncate font-medium">{{ (u.first_name + " " + u.last_name).trim() }}</div>
                          <div class="truncate text-black/60">{{ u.description }}</div>
                        </div>
                        <div
                          class="ml-2 size-5 rounded-full border border-black/20 flex items-center justify-center"
                          :class="selectedIds.includes(u.auth_user_id) ? 'bg-black text-white' : 'bg-transparent text-transparent'"
                        >
                          <UIcon name="i-akar-icons-check" class="size-3" />
                        </div>
                      </div>
                    </button>
                  </TransitionGroup>

                  <Transition name="fade">
                    <div v-if="filteredOrgUsers.length === 0" class="p-3 text-black/60">Kullanıcı yok</div>
                  </Transition>
                </div>
              </div>

              <div v-else key="step-2" class="space-y-2">
                <div class="text-black/60">Grup adı</div>
                <UInput v-model="newTitle" placeholder="Grup adı (opsiyonel)" />
                <div class="text-xs text-black/50">Üyeler: {{ selectedIds.length }}</div>
              </div>
            </Transition>
          </div>
        </template>

        <template #footer>
          <div class="flex items-center justify-between w-full">
            <UButton v-if="newStep === 2" label="Geri" color="neutral" variant="subtle" @click="newStep = 1" />

            <div class="flex items-center gap-2">
              <UButton
                v-if="newStep === 1"
                :label="newType === 'dm' ? 'DM Başlat' : 'Devam'"
                color="neutral"
                variant="solid"
                :disabled="newType === 'dm' ? selectedIds.length !== 1 : selectedIds.length < 2"
                @click="continueNewChat"
              />
              <UButton v-else label="Grubu Oluştur" color="neutral" variant="solid" :disabled="selectedIds.length < 2" @click="createDraft" />
            </div>
          </div>
        </template>
      </UModal>

      <!-- GROUP SETTINGS (Nuxt UI Modal) -->
      <UModal v-model:open="groupOpen" :title="activeThread?.title || activeThread?.display_title || 'Grup Ayarları'">
        <template #body>
          <div class="space-y-4">
            <div>
              <div class="mb-1">Grup adı</div>
              <UInput v-model="groupTitle" placeholder="Örn: Frontend Ekibi" />
            </div>

            <div>
              <div class="mb-2">Üyeler ({{ activeParticipants.length }})</div>

              <div class="rounded-xl border border-black/10 divide-y divide-black/5 max-h-56 overflow-auto">
                <TransitionGroup name="list" tag="div">
                  <div v-for="u in activeParticipants" :key="u.auth_user_id" class="flex items-center justify-between px-3 py-2">
                    <div class="min-w-0 flex items-center gap-2">
                      <UAvatar :src="avatarUrl(u.avatar_path)" :alt="fullName(u)" size="xs" />
                      <div class="min-w-0">
                        <div class="truncate font-medium">
                          {{ fullName(u) }}
                          <span v-if="u.auth_user_id === me?.auth_user_id" class="text-gray-400"> (sen) </span>
                        </div>
                        <div class="truncate">{{ u.description }}</div>
                      </div>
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

/* Step transition */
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
</style>
