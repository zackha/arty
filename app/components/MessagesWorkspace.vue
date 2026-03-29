<script setup lang="ts">
useSeoMeta({ title: "Mesajlar" });
const supabase = useSupabaseClient();
const { me, users: workspaceUsers } = useWorkspace();

const meId = computed(() => me.value?.auth_user_id || "");
const orgId = computed(() => me.value?.org_id || "");

const asArray = <T,>(data: unknown) => (Array.isArray(data) ? (data as T[]) : []);
const fullName = (u?: Pick<ChatPerson, "first_name" | "last_name"> | null) => `${u?.first_name ?? ""} ${u?.last_name ?? ""}`.trim();
const formatHm = (iso?: string | null) => (iso ? new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : "");

const q = useState("messages:q", () => "");
const input = useState("messages:input", () => "");
const listEl = ref<HTMLElement | null>(null);

const scrollToBottom = async () => {
  await nextTick();
  const el = listEl.value;
  if (!el) return;
  el.scrollTop = el.scrollHeight;
};

const threads = useState<ChatThread[]>("messages:threads", () => []);

const activeId = useState("messages:activeId", () => "");
const activeThread = computed(() => threads.value.find((t) => t.id === activeId.value) ?? null);

const draft = useState<ChatDraft | null>("messages:draft", () => null);

const hydrateThreadParticipants = async (items: ChatThread[]) => {
  const ids = items.map((t) => t.id).filter(Boolean);
  await Promise.all(
    ids.map(async (id) => {
      if (threadParticipants.value[id]) return;
      try {
        const data = await $fetch<ChatParticipant[]>(`/api/chat/threads/${id}/participants`);
        threadParticipants.value = { ...threadParticipants.value, [id]: Array.isArray(data) ? data : [] };
      } catch {
        threadParticipants.value = { ...threadParticipants.value, [id]: [] };
      }
    }),
  );
};

const mergeThreads = async (data: ChatThread[]) => {
  const incoming = asArray<ChatThread>(data);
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
  return incoming;
};

const threadsList = useLazyFetch<ChatThread[]>("/api/chat/threads", {
  key: "messages:threads",
  default: () => [],
  transform: mergeThreads,
  onResponseError() {
    threads.value = [];
  },
});

const refreshThreads = () => threadsList.refresh();

let refreshTimer: ReturnType<typeof setTimeout> | null = null;
const refreshThreadsSoon = () => {
  if (refreshTimer) return;
  refreshTimer = setTimeout(async () => {
    refreshTimer = null;
    await refreshThreads();
  }, 250);
};

const touchThread = (threadId: string, body: string, at: string, meta?: ChatThreadMeta, isOutgoing = false) => {
  const idx = threads.value.findIndex((t) => t.id === threadId);
  if (idx === -1) {
    if (!meta) return refreshThreadsSoon();
    const unread = isOutgoing || activeId.value === threadId ? 0 : 1;
    const t: ChatThread = {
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

const messages = useState<ChatMessage[]>("messages:list", () => []);
const threadParticipants = useState<Record<string, ChatParticipant[]>>("messages:participants", () => ({}));

const setThreadParticipants = (threadId: string, ps: ChatParticipant[]) => {
  threadParticipants.value = { ...threadParticipants.value, [threadId]: ps };
};

const markRead = async (threadId: string) => {
  if (!threadId) return;
  await $fetch(`/api/chat/threads/${threadId}/read`, { method: "POST" }).catch(() => {});
  const t = threads.value.find((x) => x.id === threadId);
  if (t) t.unread = 0;
};

const messagesRequest = useLazyFetch<ChatMessage[]>(() => `/api/chat/threads/${activeId.value}/messages`, {
  key: () => `messages:detail:${activeId.value}`,
  immediate: !!activeId.value,
  watch: [activeId],
  default: () => [],
  transform: (data) => {
    messages.value = asArray<ChatMessage>(data);
    return messages.value;
  },
});

const fetchMessages = async (threadId: string) => {
  if (!threadId) return;
  await messagesRequest.refresh();
  await scrollToBottom();
  await markRead(threadId);
};

const pad2 = (n: number) => String(n).padStart(2, "0");

const dayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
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

const timeline = computed<ChatTimelineItem[]>(() => {
  const out: ChatTimelineItem[] = [];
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

const participantsOfThread = (threadId: string) => {
  if (!threadId) return [] as ChatParticipant[];
  return threadParticipants.value[threadId] ?? [];
};

const activeParticipants = computed(() => participantsOfThread(activeId.value));

const fetchParticipants = async (threadId: string) => {
  if (!threadId) return;
  try {
    const data = await $fetch<ChatParticipant[]>(`/api/chat/threads/${threadId}/participants`);
    setThreadParticipants(threadId, asArray<ChatParticipant>(data));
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

const displayName = (p: ChatParticipant) => (p.auth_user_id === meId.value ? "Sen" : fullName(p));

const dmOtherOfThread = (threadId: string) => participantsOfThread(threadId).find((p) => p.auth_user_id && p.auth_user_id !== meId.value) ?? null;

const dmAvatarPathOfThread = (threadId: string) => dmOtherOfThread(threadId)?.avatar_path ?? null;

const groupAvatarsOfThread = (threadId: string) => {
  const ps = participantsOfThread(threadId).filter((p) => p.auth_user_id !== meId.value);
  return ps.slice(0, 3);
};

const dmDescriptionOfThread = (threadId: string) => dmOtherOfThread(threadId)?.description || "";

const groupNamesOfThread = (threadId: string) => {
  const ps = participantsOfThread(threadId);
  return ps.map(displayName).filter(Boolean).join(", ");
};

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
  return [] as Array<ChatPerson | ChatParticipant>;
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

const threadTitle = (t: ChatThread) => {
  if (t.display_title || t.title) return (t.display_title || t.title) as string;
  if (t.type === "dm") return fullName(dmOtherOfThread(t.id)) || "DM";
  return "Grup";
};

const threadPreview = (t: ChatThread) => t.last_message_body || (t.type === "dm" ? "DM" : "Grup");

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

const send = async () => {
  const text = input.value.trim();
  if (!text || !meId.value) return;

  input.value = "";

  const draftMeta = draft.value;
  const threadId = await ensureThread();

  const optimistic: ChatMessage = {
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
    const real = await $fetch<ChatMessage>(`/api/chat/threads/${threadId}/messages`, {
      method: "POST",
      body: { body: text },
    });

    const i = messages.value.findIndex((m) => m.id === optimistic.id);
    if (i !== -1) messages.value[i] = real;

    await markRead(threadId);
  } catch (e) {
    messages.value = messages.value.filter((m) => m.id !== optimistic.id);
    input.value = text;
    throw e;
  }
};

const onComposerKeydown = async (e: KeyboardEvent) => {
  if (e.isComposing || e.key !== "Enter" || e.shiftKey) return;
  e.preventDefault();
  if ((!activeId.value && !draft.value) || !input.value.trim()) return;
  await send();
};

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

const showNewChat = useState("messages:newChatOpen", () => false);
const newType = computed<ChatThreadType>(() => (selectedIds.value.length > 1 ? "group" : "dm"));
const newTitle = useState("messages:newTitle", () => "");
const newChatQuery = useState("messages:newChatQuery", () => "");
const selectedIds = useState<string[]>("messages:selectedIds", () => []);
const newStep = useState<1 | 2>("messages:newStep", () => 1);

const orgUsers = computed<ChatPerson[]>(() =>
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
  const users: ChatPerson[] = orgUsers.value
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
  if (newType.value === "group") newStep.value = 2;
  else createDraft();
};

const typingIds = useState<Record<string, number>>("messages:typingIds", () => ({}));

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

const subscribeActiveThread = (threadId: string) => {
  if (!threadId || !meId.value) return;

  typingIds.value = {};

  activeChannel = supabase
    .channel(`chat:${threadId}`)

    .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `thread_id=eq.${threadId}` }, async (payload) => {
      const msg = payload.new as ChatMessage;
      if (!msg?.id || messages.value.some((m) => m.id === msg.id)) return;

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

let lastTypingSentAt = 0;
watch(
  () => input.value,
  async (val) => {
    if (!activeChannel || !val?.trim()) return;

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

const groupOpen = useState("messages:groupOpen", () => false);
const groupTitle = useState("messages:groupTitle", () => "");
const groupBusy = useState("messages:groupBusy", () => false);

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
    await refreshThreads();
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

const typingTimer = setInterval(cleanupTyping, 700);

watch(
  () => [orgId.value, meId.value] as const,
  async ([org, me]) => {
    await unsubscribeList();
    if (!org || !me) return;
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
          <SfIcon name="plus.circle" weight="medium" class="size-6 text-black" />
        </button>
      </div>
      <div class="space-y-3">
        <UInput
          v-model="q"
          placeholder="Mesaj ara ya da yeni talep yaz"
          class="bg-desert-storm-50 w-full rounded-full"
          :ui="{ trailing: 'pe-1', leading: 'ps-4', base: 'py-2 placeholder:text-black/60 placeholder:text-sm' }"
          size="xl"
          variant="none">
          <template #leading>
            <SfIcon name="magnifyingglass" weight="medium" class="size-4 text-black/60" />
          </template>

          <template v-if="q" #trailing>
            <div class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-black/60 transition hover:bg-black/10 hover:text-black" @click="q = ''">
              <SfIcon name="xmark" weight="medium" class="size-3.5" />
            </div>
          </template>
        </UInput>

        <TransitionGroup name="list" tag="div" class="space-y-1">
          <button
            v-for="t in filteredThreads"
            :key="t.id"
            type="button"
            class="group hover:bg-desert-storm-50 relative w-full cursor-pointer rounded-2xl p-3 text-left transition"
            :class="t.id === activeId ? 'bg-desert-storm-50' : 'bg-transparent'"
            @click="setActive(t.id)">
            <div class="flex items-center gap-3">
              <UAvatarGroup v-if="t.type === 'group'" size="3xl" class="shrink-0">
                <AppAvatar v-for="u in groupAvatarsOfThread(t.id)" :key="u.auth_user_id" :path="u.avatar_path" :name="(u.first_name + ' ' + u.last_name).trim()" />
              </UAvatarGroup>
              <AppAvatar v-else :path="dmAvatarPathOfThread(t.id)" :name="fullName(dmOtherOfThread(t.id)) || 'DM'" size="3xl" class="shrink-0" />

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
                  <div class="truncate text-black/60">{{ threadPreview(t) }}</div>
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
          </button>
        </TransitionGroup>
      </div>
    </aside>

    <main class="flex-1">
      <Transition name="page" mode="out-in">
        <div v-if="!activeId && !draft" key="empty" class="bg-desert-storm-50 flex h-full flex-col items-center justify-between px-6 py-10 text-center">
          <div />

          <div class="flex flex-col items-center">
            <SfIcon name="bubble.left.and.text.bubble.right.fill" weight="medium" class="size-40 text-black/20" />

            <p class="mt-4 text-4xl font-light">Mesajlaşmaya Başla</p>
            <p class="mt-4 text-black/70">Ekibinizle doğrudan yazışın, grup sohbetleri oluşturun ve konuşmaları tek yerde takip edin.</p>
          </div>

          <div class="flex items-center gap-2 text-black/50">
            <SfIcon name="lock" weight="medium" class="size-5" />
            <p>Mesajlarınız, ekip içinde güvenli şekilde görüntülenir.</p>
          </div>
        </div>
        <div v-else key="message" class="bg-desert-storm-75 flex h-full flex-col bg-[url(/chat3.svg)] bg-size-[300px]">
          <header class="flex items-center justify-between bg-white px-4 py-2.5 shadow">
            <div class="flex min-w-0 items-center gap-3">
              <UAvatarGroup v-if="headerGroupAvatars.length" size="xl" class="shrink-0">
                <AppAvatar v-for="u in headerGroupAvatars" :key="u.auth_user_id" :path="u.avatar_path" :name="fullName(u)" />
              </UAvatarGroup>
              <AppAvatar v-else :path="headerSingleAvatar.avatar_path" :name="headerSingleAvatar.alt" size="xl" class="shrink-0" />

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

                <div v-else class="flex items-end gap-2" :class="it.msg.author_id === me?.auth_user_id ? 'justify-end' : 'justify-start'">
                  <div v-if="activeThread?.type === 'group' && it.msg.author_id !== me?.auth_user_id" class="shrink-0 self-start">
                    <AppAvatar :path="avatarPathOf(it.msg.author_id)" :name="nameOf(it.msg.author_id)" size="xs" />
                  </div>

                  <div class="max-w-[78%]">
                    <div
                      class="group relative rounded-2xl px-3 py-2 shadow"
                      :class="it.msg.author_id === me?.auth_user_id ? 'bg-snowy-mint-100 rounded-tr-md' : 'rounded-tl-md bg-white'">
                      <div v-if="activeThread?.type === 'group' && it.msg.author_id !== me?.auth_user_id" class="font-semibold text-black/30">{{ nameOf(it.msg.author_id) }}</div>
                      <div class="font-medium wrap-break-word whitespace-pre-wrap">
                        {{ it.msg.body }}
                      </div>

                      <NuxtTime :datetime="it.msg.created_at" relative locale="tr" class="mt-1 flex justify-end text-xs text-black/50" />

                      <button
                        v-if="it.msg.author_id === me?.auth_user_id"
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
              :ui="{ base: 'placeholder:text-black/70 placeholder:font-light' }"
              v-model="input"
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
                <SfIcon name="paperplane.fill" weight="medium" class="-ml-1 size-6 rotate-45 text-white" />
              </button>
            </Transition>
          </form>
        </div>
      </Transition>
    </main>
    <UModal v-model:open="showNewChat">
      <template #body>
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <div class="text-black/40">{{ newStep }}/2</div>
          </div>

          <Transition name="step" mode="out-in">
            <div v-if="newStep === 1" key="step-1">
              <UInput v-model="newChatQuery" placeholder="Kullanıcı ara…" icon="i-akar-icons-search" />

              <div class="max-h-[55vh] overflow-auto rounded-xl border border-black/10">
                <TransitionGroup name="list" tag="div">
                  <button
                    v-for="u in filteredOrgUsers"
                    :key="u.auth_user_id"
                    type="button"
                    class="w-full border-b border-black/10 p-3 text-left transition last:border-0"
                    :class="selectedIds.includes(u.auth_user_id) ? 'bg-black/5' : 'hover:bg-black/5'"
                    @click="toggleUser(u.auth_user_id)">
                    <div class="flex items-center gap-3">
                      <AppAvatar :path="u.avatar_path" :name="(u.first_name + ' ' + u.last_name).trim()" size="sm" class="shrink-0" />
                      <div class="min-w-0 flex-1">
                        <div class="truncate font-medium">{{ (u.first_name + " " + u.last_name).trim() }}</div>
                        <div class="truncate text-black/60">{{ u.description }}</div>
                      </div>
                      <div
                        class="ml-2 flex size-5 items-center justify-center rounded-full border border-black/20"
                        :class="selectedIds.includes(u.auth_user_id) ? 'bg-black text-white' : 'bg-transparent text-transparent'">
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
              <div class="text-black/50">Üyeler: {{ selectedIds.length }}</div>
            </div>
          </Transition>
        </div>
      </template>

      <template #footer>
        <div class="flex w-full items-center justify-between">
          <UButton v-if="newStep === 2" label="Geri" color="neutral" variant="subtle" @click="newStep = 1" />

          <div class="flex items-center gap-2">
            <UButton
              v-if="newStep === 1"
              :label="newType === 'dm' ? 'DM Başlat' : 'Devam'"
              color="neutral"
              variant="solid"
              :disabled="newType === 'dm' ? selectedIds.length !== 1 : selectedIds.length < 2"
              @click="continueNewChat" />
            <UButton v-else label="Grubu Oluştur" color="neutral" variant="solid" :disabled="selectedIds.length < 2" @click="createDraft" />
          </div>
        </div>
      </template>
    </UModal>

    <UModal v-model:open="groupOpen" :title="activeThread?.title || activeThread?.display_title || 'Grup Ayarları'">
      <template #body>
        <div class="space-y-4">
          <div>
            <div class="mb-1">Grup adı</div>
            <UInput v-model="groupTitle" placeholder="Örn: Frontend Ekibi" />
          </div>

          <div>
            <div class="mb-2">Üyeler ({{ activeParticipants.length }})</div>

            <div class="max-h-56 divide-y divide-black/5 overflow-auto rounded-xl border border-black/10">
              <TransitionGroup name="list" tag="div">
                <div v-for="u in activeParticipants" :key="u.auth_user_id" class="flex items-center justify-between px-3 py-2">
                  <div class="flex min-w-0 items-center gap-2">
                    <AppAvatar :path="u.avatar_path" :name="fullName(u)" size="xs" />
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
        <div class="flex w-full items-center justify-between gap-2">
          <div class="flex gap-2">
            <UButton label="Kaydet" color="neutral" variant="solid" :loading="groupBusy" :disabled="!groupTitle.trim()" @click="renameGroup" />
            <UButton label="Çık" color="neutral" variant="subtle" :loading="groupBusy" @click="leaveGroup" />
          </div>

          <UButton label="Grubu Sil" color="error" variant="subtle" :loading="groupBusy" @click="deleteGroup" />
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
