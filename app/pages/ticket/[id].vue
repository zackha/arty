<script setup lang="ts">
const supabase = useSupabaseClient();
const router = useRouter();
const route = useRoute();
const id = computed(() => String(route.params.id));
const url = computed(() => `/api/tickets/${id.value}`);

const { data } = await useLazyFetch<{ ticket: any }>(() => url.value);
const ticket = computed(() => data.value?.ticket ?? null);

useSeoMeta({
  title: computed(() => (ticket.value ? ticket.value.title : "")),
});

const { data: orgData } = useLazyFetch<any>("/api/org");
const orgUsers = computed(() => orgData.value?.users ?? []);

const { data: meData } = useLazyFetch("/api/me", { default: () => null });
const me = computed(() => meData.value);

const comment = ref("");

const P: Record<string, string> = { low: "Düşük", medium: "Normal", high: "Yüksek", urgent: "Acil" };
const S: Record<string, string> = { open: "Açık", in_progress: "İşleniyor", resolved: "Tamamlandı", closed: "Kapandı" };

const labelPriority = (v: string) => P[v] ?? v;
const labelStatus = (v: string) => S[v] ?? v;

const goBack = () => {
  if (window.history.length > 1) {
    router.back();
    return;
  }

  navigateTo("/");
};

const patch = async (body: any) => {
  await $fetch(url.value, { method: "PATCH", body });
  updateTicket(body);
};

const nowIso = () => new Date().toISOString();

const updateTicket = (partial: Record<string, any>) => data.value?.ticket && (data.value = { ...data.value, ticket: { ...data.value.ticket, ...partial } });

const pushTimeline = (item: any) => {
  if (!data.value?.ticket) return;
  updateTicket({ timeline: [...(data.value.ticket.timeline || []), item] });
};

const commentKeyMap = ref<Record<string, string>>({});

const timelineKey = (item: any) => {
  if (item?.__key) return item.__key;
  if (item?.type === "comment" && item?.data?.commentId) {
    return commentKeyMap.value[item.data.commentId] ?? `comment-${item.data.commentId}`;
  }
  return item?.id ?? `${item?.type}-${item?.created_at ?? ""}`;
};

const addComment = async () => {
  if (commentUploading.value) return;
  commentUploading.value = true;

  try {
    const body = comment.value.trim();
    if (!body) return;

    const localId = `local-${crypto.randomUUID()}`;
    const stableKey = `comment-${localId}`;
    const actorId = me.value?.auth_user_id ?? me.value?.id ?? ticket.value?.created_by_user?.auth_user_id;
    const files = [...commentFiles.value];
    const localAttachments = files.map((f, i) => ({
      id: `local-${localId}-${i}`,
      name: f.name,
      size: f.size,
      mime: f.type || undefined,
      url: URL.createObjectURL(f),
    }));

    if (data.value?.ticket) {
      const nextUserMap = { ...(data.value.ticket.user_map || {}) };
      if (me.value && actorId && !nextUserMap[actorId]) nextUserMap[actorId] = me.value;

      const nextTimeline = [
        ...(data.value.ticket.timeline || []),
        {
          id: localId,
          __key: stableKey,
          type: "comment",
          actor_id: actorId,
          created_at: nowIso(),
          data: { commentId: localId, message: body },
        },
      ];

      const nextAttachments = { ...(data.value.ticket.comment_attachments || {}) };
      if (localAttachments.length) nextAttachments[localId] = localAttachments;

      updateTicket({ user_map: nextUserMap, timeline: nextTimeline, comment_attachments: nextAttachments });
    }

    comment.value = "";
    clearCommentSelection();

    // 1) önce comment oluştur
    const res = await $fetch<{ ok: boolean; commentId: string }>(`${url.value}/comment`, {
      method: "POST",
      body: { body, attachments: [] }, // attachments artık burada değil
    });

    const optimistic = data.value?.ticket?.timeline?.find((x: any) => x.id === localId);
    if (optimistic) {
      optimistic.data.commentId = res.commentId;
      optimistic.__key = stableKey;
    }
    commentKeyMap.value[res.commentId] = stableKey;

    if (data.value?.ticket?.comment_attachments?.[localId]) {
      const nextAttachments = { ...(data.value.ticket.comment_attachments || {}) };
      nextAttachments[res.commentId] = nextAttachments[localId];
      delete nextAttachments[localId];
      updateTicket({ comment_attachments: nextAttachments });
    }

    // 2) commentId ile upload (paralel)
    const uploaded: NewAttachment[] = await Promise.all(
      files.map(async (f) => {
        if (f.size > 1048576) throw new Error(`1MB üstü dosya: ${f.name}`);
        const safeName = f.name.replace(/[^\w.\-() ]+/g, "_");
        const path = `tickets/${id.value}/comments/${res.commentId}/${crypto.randomUUID()}-${safeName}`;

        const { error } = await supabase.storage.from("ticket-attachments").upload(path, f, {
          upsert: false,
          contentType: f.type || undefined,
        });
        if (error) throw new Error(error.message);

        return { path, name: f.name, size: f.size, mime: f.type || undefined };
      }),
    );

    // 3) DB’ye bağla
    let serverAttachments: any[] = [];
    if (uploaded.length) {
      const r = await $fetch<{ ok: boolean; attachments: any[] }>(`${url.value}/comment/${res.commentId}/attachments`, {
        method: "POST",
        body: { attachments: uploaded },
      });
      serverAttachments = r.attachments || [];
    }

    if (localAttachments.length && data.value?.ticket) {
      const nextAttachments = { ...(data.value.ticket.comment_attachments || {}) };
      const current = nextAttachments[res.commentId] || [];
      const keep = new Set(current.map((a: any) => `${a?.name ?? ""}::${a?.size ?? ""}`));
      nextAttachments[res.commentId] = serverAttachments.filter((a: any) => keep.has(`${a?.name ?? ""}::${a?.size ?? ""}`));
      updateTicket({ comment_attachments: nextAttachments });
    }

    for (const a of localAttachments) if (a.url) URL.revokeObjectURL(a.url);
  } finally {
    commentUploading.value = false;
  }
};

const setStatus = async (status: string) => {
  if (!ticket.value || ticket.value.status === status) return;
  const from = ticket.value.status;
  const actorId = me.value?.auth_user_id ?? me.value?.id ?? ticket.value?.created_by_user?.auth_user_id;
  updateTicket({ status });
  pushTimeline({
    id: `local-${crypto.randomUUID()}`,
    __key: `status-${crypto.randomUUID()}`,
    type: "status_changed",
    actor_id: actorId,
    created_at: nowIso(),
    data: { from, to: status },
  });
  await $fetch(url.value, { method: "PATCH", body: { status } });
};

const setPriority = async (priority: string) => {
  if (!ticket.value || ticket.value.priority === priority) return;
  const from = ticket.value.priority;
  const actorId = me.value?.auth_user_id ?? me.value?.id ?? ticket.value?.created_by_user?.auth_user_id;
  updateTicket({ priority });
  pushTimeline({
    id: `local-${crypto.randomUUID()}`,
    __key: `priority-${crypto.randomUUID()}`,
    type: "priority_changed",
    actor_id: actorId,
    created_at: nowIso(),
    data: { from, to: priority },
  });
  await $fetch(url.value, { method: "PATCH", body: { priority } });
};

const setAssignee = async (assignedTo: string) => {
  if (!ticket.value || ticket.value.assigned_to === assignedTo) return;
  const from = ticket.value.assigned_to;
  const actorId = me.value?.auth_user_id ?? me.value?.id ?? ticket.value?.created_by_user?.auth_user_id;
  const assignedUser = orgUsers.value.find((u: any) => u.auth_user_id === assignedTo) ?? ticket.value.assigned_to_user;
  const nextUserMap = { ...(ticket.value.user_map || {}) };
  if (assignedUser?.auth_user_id && !nextUserMap[assignedUser.auth_user_id]) nextUserMap[assignedUser.auth_user_id] = assignedUser;
  updateTicket({ assigned_to: assignedTo, assigned_to_user: assignedUser, user_map: nextUserMap });
  pushTimeline({
    id: `local-${crypto.randomUUID()}`,
    __key: `assignee-${crypto.randomUUID()}`,
    type: "assignee_changed",
    actor_id: actorId,
    created_at: nowIso(),
    data: { from, to: assignedTo },
  });
  await $fetch(url.value, { method: "PATCH", body: { assignedTo } });
};

const editingId = ref<string | null>(null);
const editingBody = ref("");

const startEdit = (commentId: string, current: string) => {
  editingId.value = commentId;
  editingBody.value = current ?? "";
};

const cancelEdit = () => {
  editingId.value = null;
  editingBody.value = "";
};

const saveEdit = async (commentId: string) => {
  const current = ticket.value?.timeline?.find((x: any) => x.type === "comment" && x.data?.commentId === commentId);
  const from = current?.data?.message ?? "";
  const to = editingBody.value;
  const payload = to;
  const actorId = me.value?.auth_user_id ?? me.value?.id ?? ticket.value?.created_by_user?.auth_user_id;

  if (current?.data) current.data.message = to;
  pushTimeline({
    id: `local-${crypto.randomUUID()}`,
    __key: `comment-updated-${crypto.randomUUID()}`,
    type: "comment_updated",
    actor_id: actorId,
    created_at: nowIso(),
    data: { commentId, from, to, updatedAt: nowIso() },
  });

  cancelEdit();

  await $fetch(`${url.value}/comment/${commentId}`, {
    method: "PATCH",
    body: { body: payload },
  });
};

const deleteComment = async (id: string) => {
  if (!confirm("Yorumu silmek istiyor musun?")) return;
  const targetId = String(id);
  if (data.value?.ticket) {
    const nextTimeline = (data.value.ticket.timeline || []).filter((x: any) => {
      if (x.type !== "comment") return true;
      const commentId = x.data?.commentId ?? x.id;
      return String(commentId) !== targetId && String(x.id) !== targetId;
    });

    const nextAttachments = { ...(data.value.ticket.comment_attachments || {}) };
    if (nextAttachments[id]) delete nextAttachments[id];
    if (nextAttachments[targetId]) delete nextAttachments[targetId];

    updateTicket({ timeline: nextTimeline, comment_attachments: nextAttachments });
  }
  if (commentKeyMap.value[id]) delete commentKeyMap.value[id];
  if (commentKeyMap.value[targetId]) delete commentKeyMap.value[targetId];

  await $fetch(`${url.value}/comment/${id}`, { method: "DELETE" });
};

const editTitle = ref("");
const editDescription = ref("");

const isEditingDescription = ref(false);
const isTitleFocused = ref(false);

const descriptionMenuItems = computed(() => [
  [
    {
      label: "Düzenle",
      icon: "i-akar-icons-pencil",
      disabled: isEditingDescription.value,
      onSelect: () => startEditDescription(),
    },
  ],
]);

const commentMenuItems = (commentId: string, message: string) => [
  [
    {
      label: "Düzenle",
      icon: "i-akar-icons-pencil",
      onSelect: () => startEdit(commentId, message),
    },
    {
      label: "Sil",
      icon: "i-akar-icons-trash-can",
      color: "error" as const,
      onSelect: () => deleteComment(commentId),
    },
  ],
];

watchEffect(() => {
  if (!ticket.value) return;
  if (!isTitleFocused.value) editTitle.value = ticket.value.title ?? "";
  editDescription.value = ticket.value.description ?? "";
});

let titleSaveTimer: ReturnType<typeof setTimeout> | null = null;

const saveTitleNow = async () => {
  if (!ticket.value) return;
  const value = editTitle.value.trim();
  if (!value) {
    editTitle.value = ticket.value.title ?? "";
    return;
  }
  if (value === (ticket.value.title ?? "")) return;

  await $fetch(url.value, { method: "PATCH", body: { title: value } });
  if (data.value?.ticket) data.value.ticket.title = value;
};

const queueTitleSave = () => {
  if (!ticket.value) return;
  if (titleSaveTimer) clearTimeout(titleSaveTimer);
  titleSaveTimer = setTimeout(saveTitleNow, 250);
};

const startEditDescription = () => {
  if (!ticket.value) return;
  editDescription.value = ticket.value.description ?? "";
  isEditingDescription.value = true;
};

const cancelEditDescription = () => {
  isEditingDescription.value = false;
  editDescription.value = ticket.value?.description ?? "";
};

const saveDescription = async () => {
  const from = ticket.value?.description ?? null;
  const to = editDescription.value;
  const actorId = me.value?.auth_user_id ?? me.value?.id ?? ticket.value?.created_by_user?.auth_user_id;

  updateTicket({ description: to });
  pushTimeline({
    id: `local-${crypto.randomUUID()}`,
    __key: `description-${crypto.randomUUID()}`,
    type: "updated",
    actor_id: actorId,
    created_at: nowIso(),
    data: { description: { from, to } },
  });

  isEditingDescription.value = false;
  await patch({ description: to });
};

const deleteTicket = async () => {
  if (!confirm("Talebi silmek istiyor musun?")) return;
  await $fetch(url.value, { method: "DELETE" });
  await navigateTo("/");
};

const avatarUrl = (p?: string | null) => {
  if (!p) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(p).data.publicUrl;
};

type NewAttachment = { path: string; name: string; size: number; mime?: string };

const newFiles = ref<File[]>([]);
const uploading = ref(false);

const onNewFiles = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const picked = Array.from(input.files ?? []);

  // aynı dosyayı tekrar seçerse diye basit dedupe (name+size)
  const key = (f: File) => `${f.name}::${f.size}`;
  const existing = new Set(newFiles.value.map(key));

  for (const f of picked) {
    if (!existing.has(key(f))) newFiles.value.push(f);
  }

  // aynı dosyayı tekrar seçebilmek için
  input.value = "";
};

const removeSelectedFile = (idx: number) => {
  newFiles.value.splice(idx, 1);
};

const clearSelected = () => {
  newFiles.value = [];
};

const downloadUrl = (path: string) => supabase.storage.from("ticket-attachments").getPublicUrl(path).data.publicUrl;

const addAttachments = async () => {
  if (uploading.value) return;
  uploading.value = true;

  try {
    const files = [...newFiles.value];
    if (!files.length) return;
    if (files.some((f) => f.size > 1048576)) throw new Error("1MB üstü dosya var");

    const attachments = files.map((f) => ({
      path: `tickets/${id.value}/${crypto.randomUUID()}-${f.name.replace(/[^\\w.\-() ]+/g, "_")}`,
      name: f.name,
      size: f.size,
      mime: f.type || undefined,
    }));

    const optimistic = attachments.map((a) => ({
      id: `local-${crypto.randomUUID()}`,
      path: a.path,
      name: a.name,
      size: a.size,
      mime: a.mime ?? null,
      created_at: nowIso(),
      uploader_id: me.value?.auth_user_id ?? me.value?.id ?? null,
    }));

    if (data.value?.ticket) {
      const current = data.value.ticket.attachments || [];
      updateTicket({ attachments: [...current, ...optimistic] });
    }

    clearSelected();

    await Promise.all(
      files.map(async (f, i) => {
        const a = attachments[i];
        if (!a) throw new Error("Attachment mapping error: missing attachment for selected file.");
        const { error } = await supabase.storage.from("ticket-attachments").upload(a.path, f, { upsert: false, contentType: f.type || undefined });
        if (error) throw new Error(error.message);
      }),
    );

    const res = await $fetch<{ ok: boolean; attachments: any[] }>(`${url.value}/attachments`, {
      method: "POST",
      body: { attachments },
    });

    if (data.value?.ticket) {
      const current = data.value.ticket.attachments || [];
      const byPath = new Map((res.attachments || []).map((a: any) => [a.path, a]));
      updateTicket({ attachments: current.map((a: any) => byPath.get(a.path) ?? a) });
    }
  } finally {
    uploading.value = false;
  }
};

const removeAttachment = async (attachmentId: string) => {
  if (!confirm("Dosyayı silmek istiyor musun?")) return;
  if (data.value?.ticket) {
    const next = (data.value.ticket.attachments || []).filter((x: any) => x.id !== attachmentId);
    updateTicket({ attachments: next });
  }
  await $fetch(`${url.value}/attachments/${attachmentId}`, { method: "DELETE" });
};

const commentFiles = ref<File[]>([]);
const commentUploading = ref(false);

const onCommentFiles = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const picked = Array.from(input.files ?? []);

  // basit dedupe (name+size)
  const key = (f: File) => `${f.name}::${f.size}`;
  const existing = new Set(commentFiles.value.map(key));
  for (const f of picked) if (!existing.has(key(f))) commentFiles.value.push(f);

  input.value = "";
};

const removeSelectedCommentFile = (idx: number) => {
  commentFiles.value.splice(idx, 1);
};

const clearCommentSelection = () => {
  commentFiles.value = [];
};

const deleteCommentAttachment = async (attachment: any, commentId: string) => {
  if (!confirm("Dosyayı silmek istiyor musun?")) return;
  const isLocal = !attachment?.path || String(attachment?.id || "").startsWith("local-");
  if (attachment?.url) URL.revokeObjectURL(attachment.url);
  if (data.value?.ticket?.comment_attachments?.[commentId]) {
    const next = { ...(data.value.ticket.comment_attachments || {}) };
    next[commentId] = (next[commentId] || []).filter((x: any) => x.id !== attachment.id);
    updateTicket({ comment_attachments: next });
  }

  if (!isLocal) {
    await $fetch(`${url.value}/comment/${commentId}/${attachment.id}`, { method: "DELETE" });
  }
};

const commentUpdatedMap = computed(() => {
  const map: Record<string, { from?: string; to?: string; updatedAt?: string }> = {};
  const tl = ticket.value?.timeline ?? [];

  for (const item of tl) {
    if (item.type !== "comment_updated") continue;
    const commentId = item.data?.commentId;
    if (!commentId) continue;

    const next = {
      from: item.data?.from ?? "",
      to: item.data?.to ?? "",
      updatedAt: item.data?.updatedAt ?? item.created_at ?? "",
    };

    const current = map[commentId];
    if (!current) {
      map[commentId] = next;
      continue;
    }

    const currentTime = new Date(current.updatedAt || 0).getTime();
    const nextTime = new Date(next.updatedAt || 0).getTime();
    if (nextTime >= currentTime) map[commentId] = next;
  }

  return map;
});

const descriptionUpdated = computed(() => {
  const evs = ticket.value?.timeline ?? [];
  let last: { from?: string | null; to?: string | null; updatedAt?: string; actorId?: string | null } | null = null;

  for (const ev of evs) {
    if (ev.type !== "updated") continue;
    const d = ev.data?.description;
    if (!d) continue;

    last = {
      from: d.from ?? null,
      to: d.to ?? null,
      updatedAt: ev.created_at ?? "",
      actorId: ev.actor_id ?? null,
    };
  }

  return last;
});

const assigneeModel = computed({
  get: () => (ticket.value?.assigned_to ? String(ticket.value.assigned_to) : ""),
  set: (value) => setAssignee(String(value)),
});

const statusModel = computed({
  get: () => ticket.value?.status ?? "",
  set: (value) => setStatus(String(value)),
});

const priorityModel = computed({
  get: () => ticket.value?.priority ?? "",
  set: (value) => setPriority(String(value)),
});
</script>

<template>
  <section class="overflow-auto">
    <Transition name="page" mode="out-in">
      <p v-if="!ticket" class="flex gap-3 max-w-4xl mx-auto">Yükleniyor...</p>
      <div v-else class="space-y-5 max-w-4xl mx-auto py-6">
        <!-- Header -->
        <header class="flex space-x-3">
          <button
            type="button"
            class="bg-black/5 border border-black/10 my-1 inline-flex transition items-center hover:bg-black/10 justify-center rounded-full size-6 cursor-pointer"
            @click="goBack"
          >
            <UIcon name="i-akar-icons-arrow-left" class="size-3.5 text-black" />
          </button>
          <div class="flex-1 flex flex-col">
            <UInput
              v-model="editTitle"
              variant="none"
              size="lg"
              class="bg-transparent outline-none flex-1 font-semibold tracking-tight"
              @update:model-value="queueTitleSave"
              @focus="isTitleFocused = true"
              @blur="
                isTitleFocused = false;
                saveTitleNow();
              "
            />
            <div class="flex px-3 gap-2">
              <p
                class="inline-flex text-white items-center gap-1.5 px-1.5 py-1 rounded-full border"
                :class="
                  ticket.status === 'closed'
                    ? ' border-purple-700 bg-purple-600'
                    : ticket.status === 'resolved'
                      ? ' border-emerald-700 bg-emerald-600'
                      : ticket.status === 'in_progress'
                        ? ' border-amber-700 bg-amber-600'
                        : ' border-green-700 bg-green-600'
                "
              >
                <UIcon
                  :name="
                    ticket.status === 'closed'
                      ? 'i-akar-icons-circle-check-fill'
                      : ticket.status === 'in_progress'
                        ? 'i-akar-icons-circle-alert-fill'
                        : ticket.status === 'resolved'
                          ? 'i-akar-icons-circle-fill'
                          : 'i-akar-icons-radio-fill'
                  "
                  class="size-2.5 rounded-full"
                />
                <span class="tracking-wide font-semibold top-px relative text-[11px]">{{ labelStatus(ticket.status) }}</span>
              </p>
              <p
                class="inline-flex items-center px-2 pl-2.5 py-1 rounded-full border"
                :class="
                  ticket.priority === 'urgent'
                    ? ' border-red-500 bg-red-200 text-red-700'
                    : ticket.priority === 'high'
                      ? ' border-orange-500 bg-orange-200 text-orange-700'
                      : ticket.priority === 'medium'
                        ? ' border-blue-500 bg-blue-200 text-blue-700'
                        : ' border-slate-500 bg-slate-200 text-slate-700'
                "
              >
                <span class="tracking-wide font-semibold top-px relative text-[11px]">{{ labelPriority(ticket.priority) }}</span>
              </p>
            </div>
          </div>
        </header>
        <!-- Content -->
        <div class="flex space-x-9">
          <main class="w-3/5 space-y-6">
            <section>
              <!-- Comment -->
              <article class="flex space-x-3">
                <UAvatar
                  :src="avatarUrl(ticket.created_by_user?.avatar_path)"
                  :alt="`${ticket.created_by_user?.first_name} ${ticket.created_by_user?.last_name}`"
                  size="xs"
                  class="mt-1 border border-black/10"
                />
                <div class="flex-1 border border-black/15 bg-zinc-50/40 rounded-lg overflow-auto">
                  <header class="bg-black/5 px-3 py-2 flex border-b border-black/10 items-center justify-between gap-2">
                    <p class="space-x-2">
                      <span class="font-semibold">{{ ticket.created_by_user?.first_name }} {{ ticket.created_by_user?.last_name }}</span>
                      <span class="text-black/40">
                        <NuxtTime locale="tr-TR" :datetime="ticket.created_at" relative />
                        <span v-if="descriptionUpdated?.from"> • </span>
                        <UPopover mode="hover" v-if="descriptionUpdated?.from">
                          <template #content>
                            <div class="space-y-1 p-3 w-64 text-[11px]">
                              <p class="whitespace-pre-wrap">{{ descriptionUpdated?.from }}</p>
                              <NuxtTime v-if="descriptionUpdated?.updatedAt" locale="tr-TR" class="text-black/40" :datetime="descriptionUpdated?.updatedAt" relative />
                            </div>
                          </template>
                          <span class="underline cursor-pointer">düzenlendi</span>
                        </UPopover>
                      </span>
                    </p>
                    <UDropdownMenu :items="descriptionMenuItems" :content="{ align: 'end', side: 'bottom', sideOffset: 6 }" size="xs">
                      <UButton icon="i-akar-icons-more-horizontal" variant="ghost" color="neutral" size="xs" />
                    </UDropdownMenu>
                  </header>
                  <div class="space-y-2">
                    <template v-if="isEditingDescription">
                      <UTextarea v-model="editDescription" autoresize size="xs" class="w-full" variant="none" :ui="{ base: 'p-3' }" />
                      <div class="flex justify-end gap-2 p-3 pt-0">
                        <button class="underline" @click="cancelEditDescription">İptal</button>
                        <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" @click="saveDescription">Kaydet</button>
                      </div>
                    </template>

                    <template v-else>
                      <p class="whitespace-pre-wrap p-3">{{ ticket.description }}</p>
                    </template>
                  </div>
                </div>
              </article>
              <!-- Timeline  -->
              <TransitionGroup name="timeline" tag="div">
                <div v-for="(item, i) in ticket.timeline.filter((x: any) => !['comment_updated', 'updated', 'created'].includes(x.type))" :key="timelineKey(item)">
                  <div v-if="i !== ticket.timeline.length" class="w-px h-5 border-r border-black/15 pl-16"></div>
                  <!-- Comment -->
                  <article v-if="item.type === `comment`" class="flex space-x-3">
                    <UAvatar
                      :src="avatarUrl(ticket.user_map?.[item.actor_id]?.avatar_path)"
                      :alt="`${ticket.user_map?.[item.actor_id]?.first_name} ${ticket.user_map?.[item.actor_id]?.last_name}`"
                      size="xs"
                      class="mt-1 border border-black/10"
                    />

                    <div class="flex-1 rounded-lg bg-zinc-50/40 border border-black/15 overflow-auto">
                      <header class="bg-black/5 px-3 py-2 flex border-b border-black/10 items-center justify-between gap-2">
                        <p class="space-x-2">
                          <span class="font-semibold">{{ ticket.user_map?.[item.actor_id]?.first_name }} {{ ticket.user_map?.[item.actor_id]?.last_name }}</span>
                          <span class="text-black/40">
                            <span><NuxtTime locale="tr-TR" :datetime="item.created_at" relative /></span>
                            <span v-if="commentUpdatedMap?.[item.data.commentId]?.from"> • </span>
                            <UPopover mode="hover" v-if="commentUpdatedMap?.[item.data.commentId]?.from">
                              <template #content>
                                <div class="space-y-1 p-3 text-[11px]">
                                  <p class="whitespace-pre-wrap">{{ commentUpdatedMap?.[item.data.commentId]?.from }}</p>
                                  <NuxtTime
                                    v-if="commentUpdatedMap?.[item.data.commentId]?.updatedAt"
                                    locale="tr-TR"
                                    class="text-black/40"
                                    :datetime="commentUpdatedMap?.[item.data.commentId]?.updatedAt || item.created_at"
                                    relative
                                  />
                                </div>
                              </template>
                              <span class="underline cursor-pointer">düzenlendi</span>
                            </UPopover>
                          </span>
                        </p>

                        <UDropdownMenu :items="commentMenuItems(item.data.commentId, item.data.message)" :content="{ align: 'end', side: 'bottom', sideOffset: 6 }" size="xs">
                          <UButton icon="i-akar-icons-more-horizontal" variant="ghost" color="neutral" size="xs" />
                        </UDropdownMenu>
                      </header>

                      <div v-if="editingId === item.data.commentId">
                        <UTextarea v-model="editingBody" autoresize size="xs" class="w-full" variant="none" :ui="{ base: 'p-3' }" />
                        <div class="flex justify-end gap-2 p-3 pt-0">
                          <button class="underline" @click="cancelEdit">İptal</button>
                          <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" @click="saveEdit(item.data.commentId)">Kaydet</button>
                        </div>
                      </div>

                      <div v-else class="whitespace-pre-wrap p-3">
                        {{ item.data.message }}

                        <!-- yorum dosyaları -->
                        <div v-if="ticket.comment_attachments?.[item.data.commentId]?.length" class="mt-3 flex flex-wrap gap-2">
                          <a
                            :href="f.url ?? downloadUrl(f.path)"
                            target="_blank"
                            rel="noreferrer"
                            v-for="f in ticket.comment_attachments[item.data.commentId]"
                            :key="f.id"
                            class="flex gap-2 border py-1 pl-2 px-1.5 rounded-full border-black/15 items-center hover:bg-black/5 transition"
                          >
                            <span class="inline-flex items-center gap-1">
                              <UIcon name="i-akar-icons-file" class="size-2.5" />
                              <span class="mt-px text-[11px] truncate max-w-80">
                                {{ f.name }}
                              </span>
                            </span>
                            <button
                              type="button"
                              @click.stop.prevent="deleteCommentAttachment(f, item.data.commentId)"
                              class="bg-black/10 cursor-pointer hover:bg-black/15 transition rounded-full size-3.5 flex items-center justify-center"
                            >
                              <UIcon class="size-2.5 text-black/40" name="i-akar-icons-x-small" />
                            </button>
                          </a>
                        </div>
                      </div>
                    </div>
                  </article>
                  <!-- Status -->
                  <div v-if="item.type === `status_changed`" class="ml-13.5 inline-flex py-0.5 text-[11px] items-center gap-1.5">
                    <div
                      class="size-5 rounded-full flex items-center justify-center"
                      :class="
                        item.data?.to === 'closed'
                          ? '  bg-purple-600'
                          : item.data?.to === 'resolved'
                            ? '  bg-emerald-600'
                            : item.data?.to === 'in_progress'
                              ? '  bg-amber-600'
                              : '  bg-green-600'
                      "
                    >
                      <UIcon
                        :name="
                          item.data?.to === 'closed'
                            ? 'i-akar-icons-circle-check'
                            : item.data?.to === 'in_progress'
                              ? 'i-akar-icons-circle-alert'
                              : item.data?.to === 'resolved'
                                ? 'i-akar-icons-circle-fill'
                                : 'i-akar-icons-circle'
                        "
                        class="size-3 text-white"
                      />
                    </div>
                    <span class="font-bold"> {{ ticket.user_map?.[item.actor_id]?.first_name }} </span> durumu
                    <UTooltip :delay-duration="0">
                      <template #content>
                        <NuxtTime locale="tr-TR" :datetime="item.created_at" relative />
                      </template>
                      <span class="font-semibold underline cursor-pointer">{{ labelStatus(item.data.to) }}</span>
                    </UTooltip>
                    olarak güncelledi
                  </div>
                  <!-- Assignee -->
                  <div v-if="item.type === `assignee_changed`" class="ml-13.5 inline-flex py-0.5 text-[11px] items-center gap-1.5">
                    <div class="size-5 bg-black/15 rounded-full flex items-center justify-center"><UIcon name="i-akar-icons-person" class="size-3 text-black/50" /></div>
                    <span class="font-bold"> {{ ticket.user_map?.[item.actor_id]?.first_name }} </span> sorumluyu
                    <UTooltip :delay-duration="0">
                      <template #content>
                        <NuxtTime locale="tr-TR" :datetime="item.created_at" relative />
                      </template>
                      <span class="font-semibold underline cursor-pointer">{{ ticket.user_map?.[item.data.to]?.first_name }} {{ ticket.user_map?.[item.data.to]?.last_name }}</span>
                    </UTooltip>
                    olarak güncelledi
                  </div>
                  <!-- Priority -->
                  <div v-if="item.type === `priority_changed`" class="ml-13.5 inline-flex py-0.5 text-[11px] items-center gap-1.5">
                    <div class="size-5 bg-black/15 rounded-full flex items-center justify-center"><UIcon name="i-akar-icons-pointing-up" class="size-3 text-black/50" /></div>
                    <span class="font-bold"> {{ ticket.user_map?.[item.actor_id]?.first_name }} </span> önceliği
                    <p
                      class="inline-flex items-center px-1.5 py-px rounded-full border"
                      :class="
                        item.data?.to === 'urgent'
                          ? 'text-red-700 bg-red-200 border-red-500'
                          : item.data?.to === 'high'
                            ? 'text-orange-700 bg-orange-200 border-orange-500'
                            : item.data?.to === 'medium'
                              ? 'text-blue-700 bg-blue-200 border-blue-500'
                              : 'text-slate-700 bg-slate-200 border-slate-500'
                      "
                    >
                      <UTooltip :delay-duration="0">
                        <template #content>
                          <NuxtTime locale="tr-TR" :datetime="item.created_at" relative />
                        </template>
                        <span class="tracking-wide font-semibold top-px relative text-[10px] cursor-pointer"> {{ labelPriority(item.data.to) }}</span>
                      </UTooltip>
                    </p>
                    olarak güncelledi
                  </div>
                </div>
              </TransitionGroup>
            </section>
            <!-- Add Comment -->
            <section class="flex space-x-3">
              <UAvatar :src="avatarUrl(me?.avatar_path)" :alt="`${me?.first_name} ${me?.last_name}`" size="xs" class="mt-1 border border-black/15" />
              <div class="flex-1 flex flex-col space-y-2 pt-2">
                <p class="font-semibold">Yorum yaz</p>

                <div class="border border-black/15 p-3 rounded-lg bg-zinc-50/40 overflow-auto">
                  <UTextarea
                    v-model="comment"
                    placeholder="ek bilgi, güncelleme veya not paylaşın..."
                    :rows="3"
                    autoresize
                    size="xs"
                    variant="none"
                    :ui="{ base: 'p-0 placeholder:text-black/30' }"
                    class="w-full"
                  />
                  <div class="flex items-end mt-1.5">
                    <!-- Seçilen yorum dosyaları -->
                    <div class="text-black/60 flex-1 w-full space-y-2">
                      <div class="flex flex-wrap gap-2">
                        <div
                          v-for="(f, i) in commentFiles"
                          :key="`${f.name}-${f.size}-${i}`"
                          class="flex gap-2 border py-1 pl-2 px-1.5 rounded-full border-black/15 items-center hover:bg-black/5 transition"
                        >
                          <span class="inline-flex items-center gap-1">
                            <UIcon name="i-akar-icons-file" class="size-2.5" />
                            <span class="mt-px text-[11px] truncate max-w-60">
                              {{ f.name }}
                            </span>
                            <span v-if="f.size > 1048576" class="text-[11px] truncate text-red-600">(1MB üstü)</span>
                          </span>
                          <button
                            type="button"
                            @click.stop.prevent="removeSelectedCommentFile(i)"
                            class="bg-black/10 cursor-pointer hover:bg-black/15 transition rounded-full size-3.5 flex items-center justify-center"
                          >
                            <UIcon class="size-2.5 text-black/40" name="i-akar-icons-x-small" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <div class="space-x-4 flex justify-end items-center">
                      <label class="cursor-pointer">
                        <UIcon name="i-akar-icons-attach" class="size-4 mt-1.5 text-black/50 hover:text-black" />
                        <input type="file" multiple class="hidden" @change="onCommentFiles" />
                      </label>
                      <select v-model="assigneeModel" class="bg-black/10 outline-none">
                        <option v-for="u in orgUsers" :key="u.auth_user_id" :value="u.auth_user_id">{{ u.first_name }} {{ u.last_name }}</option>
                      </select>

                      <select v-model="statusModel" class="bg-black/10 outline-none">
                        <option v-for="[value] in Object.entries(S)" :key="value" :value="value">{{ labelStatus(value) }}</option>
                      </select>

                      <select v-model="priorityModel" class="bg-black/10 outline-none">
                        <option v-for="[value] in Object.entries(P)" :key="value" :value="value">{{ labelPriority(value) }}</option>
                      </select>
                      <UButton
                        icon="i-akar-icons-arrow-up"
                        size="sm"
                        :disabled="commentUploading || commentFiles.some((f) => f.size > 1048576) || !comment.trim().length"
                        :loading="commentUploading"
                        loading-icon="i-akar-icons-arrow-clockwise"
                        @click="addComment"
                        class="rounded-full cursor-pointer"
                      ></UButton>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </main>
          <aside class="w-2/5 flex flex-col sticky top-6 self-start">
            <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 pb-3">
              <h2 class="font-semibold">Talebi Açan</h2>
              <dd>{{ ticket.created_by_user.first_name }} {{ ticket.created_by_user.last_name }}</dd>

              <h2 class="font-semibold">Sorumlu</h2>
              <dd>{{ ticket.assigned_to_user.first_name }} {{ ticket.assigned_to_user.last_name }}</dd>

              <h2 class="font-semibold">Departman</h2>
              <dd>Finans</dd>

              <h2 class="font-semibold">Etiketler</h2>
              <dd>fiyat, rakip, analiz, strateji</dd>
            </dl>
            <section class="flex flex-col py-3 border-t border-black/10">
              <header class="flex items-center justify-between">
                <h2 class="font-semibold">Ekler</h2>

                <label class="underline cursor-pointer">
                  Dosya seç
                  <input type="file" multiple class="hidden" @change="onNewFiles" />
                </label>
              </header>

              <!-- Seçilen dosyalar (henüz yüklenmedi) -->
              <div v-if="newFiles.length" class="space-y-2">
                <p class="text-black/60">Seçilenler</p>

                <div v-for="(f, i) in newFiles" :key="`${f.name}-${f.size}-${i}`" class="flex items-center justify-between gap-2">
                  <p class="flex-1">
                    {{ f.name }} ({{ Math.ceil(f.size / 1024) }} KB)
                    <span v-if="f.size > 1048576" class="text-red-600"> - 1MB üstü</span>
                  </p>

                  <button class="underline" @click="removeSelectedFile(i)">Kaldır</button>
                </div>

                <div class="flex items-center justify-end gap-3 pt-1">
                  <button class="underline" @click="clearSelected">Temizle</button>
                  <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" :disabled="uploading || newFiles.some((f) => f.size > 1048576)" @click="addAttachments">
                    {{ uploading ? "Yükleniyor..." : "Yükle" }}
                  </button>
                </div>
              </div>

              <!-- Yüklenmiş dosyalar -->
              <div v-if="ticket?.attachments?.length" class="space-y-2">
                <p class="text-black/60">Yüklenenler</p>

                <div v-for="f in ticket.attachments" :key="f.id" class="flex items-center justify-between gap-2">
                  <a class="underline flex-1" :href="downloadUrl(f.path)" target="_blank" rel="noreferrer"> {{ f.name }} ({{ Math.ceil(f.size / 1024) }} KB) </a>

                  <button class="underline" @click="removeAttachment(f.id)">Sil</button>
                </div>
              </div>

              <p v-if="!newFiles.length && !ticket?.attachments?.length" class="text-black/50">Ek yok</p>
            </section>
            <section class="flex flex-col py-3 border-t border-black/10">
              <h2 class="font-semibold mb-2">Katılımcılar</h2>
              <UAvatarGroup v-if="ticket?.ticket_seen_by?.length">
                <UPopover mode="hover" v-for="x in ticket.ticket_seen_by" :key="x.user.auth_user_id">
                  <template #content>
                    <div class="px-3 py-2.5 text-[11px] flex items-center gap-2">
                      <UAvatar :src="avatarUrl(x.user.avatar_path)" :alt="`${x.user.first_name} ${x.user.last_name}`" size="sm" class="border border-black/5" />
                      <div class="flex-1">
                        <p class="font-medium text-black/90 leading-tight">{{ x.user.first_name }} {{ x.user.last_name }}</p>
                        <div class="flex items-center gap-1.5 text-[10px] text-black/45">
                          <span class="inline-block size-2 rounded-full bg-emerald-500/70" />
                          <NuxtTime locale="tr-TR" :datetime="x.seen_at" relative class="mt-0.5" />
                        </div>
                      </div>
                    </div>
                  </template>
                  <UAvatar :src="avatarUrl(x.user.avatar_path)" :alt="`${x.user.first_name} ${x.user.last_name}`" size="xs" class="cursor-pointer" />
                </UPopover>
              </UAvatarGroup>
            </section>
            <section class="flex flex-col py-3 border-t border-black/10">
              <button class="inline-flex text-red-600 hover:underline cursor-pointer space-x-2" @click="deleteTicket">
                <UIcon name="i-akar-icons-trash-can" class="size-3 text-red-600" />
                <span>Talebi Sil</span>
              </button>
            </section>
          </aside>
        </div>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.timeline-enter-active,
.timeline-leave-active,
.timeline-move {
  transition: all 0.2s ease;
}

.timeline-enter-from,
.timeline-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
</style>
