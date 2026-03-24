<script setup lang="ts">
type Props = {
  pending: boolean;
  ticket?: unknown;
};

const props = defineProps<Props>();
const { updateDetail, patchTicket } = useTickets();

const localTicket = ref<any>(props.ticket ?? null);
const ticket = computed(() => localTicket.value);

watch(
  () => props.ticket,
  (next) => {
    localTicket.value = next ?? null;
  },
);

const id = computed(() => String(ticket.value?.id ?? ""));
const url = computed(() => `/api/tickets/${id.value}`);

const P: Record<string, string> = { low: "Düşük", medium: "Normal", high: "Yüksek", urgent: "Acil" };
const S: Record<string, string> = { open: "Açık", in_progress: "İşleniyor", resolved: "Tamamlandı", closed: "Kapandı" };

const labelPriority = (v: string) => P[v] ?? v;
const labelStatus = (v: string) => S[v] ?? v;

const editTitle = ref("");
const isTitleFocused = ref(false);
const editDescription = ref("");
const isEditingDescription = ref(false);
const comment = ref("");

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

  await patchTicket({ title: value });
};

const queueTitleSave = () => {
  if (titleSaveTimer) clearTimeout(titleSaveTimer);
  titleSaveTimer = setTimeout(saveTitleNow, 250);
};

const supabase = useSupabaseClient();
const { me, users: workspaceUsers } = useWorkspace();

useSeoMeta({
  title: computed(() => (ticket.value ? ticket.value.title : "")),
});

const downloadUrl = (file: { url?: string | null }) => file?.url ?? "";

const updateTicket = (partial: Record<string, any>) => {
  if (!ticket.value) return;
  const next = { ...ticket.value, ...partial };
  localTicket.value = next;
  updateDetail(partial);
};

const removeById = <T extends { id: any }>(list: T[], id: any) => list.filter((x) => x.id !== id);

const nowIso = () => new Date().toISOString();

const getActorId = () => me.value?.auth_user_id ?? me.value?.id ?? ticket.value?.created_by_user?.auth_user_id;

const users = computed(() => (workspaceUsers.value || []).filter((u: any) => u.auth_user_id !== ticket.value?.created_by));

const pushTimeline = (item: any) => {
  updateTicket({ timeline: [...(ticket.value.timeline || []), item] });
};

const pushEvent = (type: string, data: any, key = type) => {
  pushTimeline({
    id: `local-${crypto.randomUUID()}`,
    __key: `${key}-${crypto.randomUUID()}`,
    type,
    actor_id: getActorId(),
    created_at: nowIso(),
    data,
  });
};

const setTicketValue = async (field: "status" | "priority", value: string, eventKey: string, eventType: string) => {
  if (!ticket.value || ticket.value[field] === value) return;
  const from = ticket.value[field];
  updateTicket({ [field]: value });
  pushEvent(eventType, { from, to: value }, eventKey);
  await patchTicket({ [field]: value });
};

const setStatus = async (status: string) => {
  await setTicketValue("status", status, "status", "status_changed");
};

const setPriority = async (priority: string) => {
  await setTicketValue("priority", priority, "priority", "priority_changed");
};

const setAssignee = async (assignedTo: string) => {
  if (!ticket.value || ticket.value.assigned_to === assignedTo) return;
  const from = ticket.value.assigned_to;
  const assignedUser = users.value.find((u: any) => u.auth_user_id === assignedTo) ?? ticket.value.assigned_to_user;
  const nextUserMap = { ...(ticket.value.user_map || {}) };
  if (assignedUser?.auth_user_id && !nextUserMap[assignedUser.auth_user_id]) nextUserMap[assignedUser.auth_user_id] = assignedUser;
  updateTicket({ assigned_to: assignedTo, assigned_to_user: assignedUser, user_map: nextUserMap });
  pushEvent("assignee_changed", { from, to: assignedTo }, "assignee");
  await patchTicket({ assignedTo });
};

const safeName = (name: string) => name.replace(/[^\w.\-() ]+/g, "_");

const pushFiles = (list: Ref<File[]>, e: Event) => {
  const input = e.target as HTMLInputElement;
  const picked = Array.from(input.files ?? []);
  const key = (f: File) => `${f.name}::${f.size}`;
  const existing = new Set(list.value.map(key));
  for (const f of picked) if (!existing.has(key(f))) list.value.push(f);
  input.value = "";
};

const removeAt = <T,>(list: Ref<T[]>, idx: number) => list.value.splice(idx, 1);
const clearList = <T,>(list: Ref<T[]>) => (list.value = [] as T[]);

const commentFiles = ref<File[]>([]);
const commentUploading = ref(false);
const newFiles = ref<File[]>([]);
const uploading = ref(false);

const onCommentFiles = (e: Event) => {
  pushFiles(commentFiles, e);
};

const removeSelectedCommentFile = (idx: number) => {
  removeAt(commentFiles, idx);
};

const clearCommentSelection = () => {
  clearList(commentFiles);
};

const onNewFiles = (e: Event) => {
  pushFiles(newFiles, e);
};

const removeSelectedFile = (idx: number) => {
  removeAt(newFiles, idx);
};

const clearSelected = () => {
  clearList(newFiles);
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
    const actorId = getActorId();
    const files = [...commentFiles.value];
    const nextCommentCount = Number(ticket.value?.comment_count ?? 0) + 1;
    const localAttachments = files.map((f, i) => ({
      id: `local-${localId}-${i}`,
      name: f.name,
      size: f.size,
      mime: f.type || undefined,
      url: URL.createObjectURL(f),
    }));

    if (ticket.value) {
      const nextUserMap = { ...(ticket.value.user_map || {}) };
      if (me.value && actorId && !nextUserMap[actorId]) nextUserMap[actorId] = me.value;

      const nextTimeline = [
        ...(ticket.value.timeline || []),
        {
          id: localId,
          __key: stableKey,
          type: "comment",
          actor_id: actorId,
          created_at: nowIso(),
          data: { commentId: localId, message: body },
        },
      ];

      const nextAttachments = { ...(ticket.value.comment_attachments || {}) };
      if (localAttachments.length) nextAttachments[localId] = localAttachments;

      updateTicket({
        user_map: nextUserMap,
        timeline: nextTimeline,
        comment_attachments: nextAttachments,
        comment_count: nextCommentCount,
      });
    }

    comment.value = "";
    clearCommentSelection();

    // 1) önce comment oluştur
    const res = await $fetch<{ ok: boolean; commentId: string }>(`${url.value}/comment`, {
      method: "POST",
      body: { body, attachments: [] }, // attachments artık burada değil
    });

    const optimistic = ticket.value?.timeline?.find((x: any) => x.id === localId);
    if (optimistic) {
      optimistic.data.commentId = res.commentId;
      optimistic.__key = stableKey;
    }
    commentKeyMap.value[res.commentId] = stableKey;

    if (ticket.value?.comment_attachments?.[localId]) {
      const nextAttachments = { ...(ticket.value.comment_attachments || {}) };
      nextAttachments[res.commentId] = nextAttachments[localId];
      delete nextAttachments[localId];
      updateTicket({ comment_attachments: nextAttachments });
    }

    // 2) commentId ile upload (paralel)
    const uploaded: TicketAttachmentUpload[] = await Promise.all(
      files.map(async (f) => {
        if (f.size > 1048576) throw new Error(`1MB üstü dosya: ${f.name}`);
        const path = `tickets/${id.value}/comments/${res.commentId}/${crypto.randomUUID()}-${safeName(f.name)}`;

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

    if (localAttachments.length && ticket.value) {
      const nextAttachments = { ...(ticket.value.comment_attachments || {}) };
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

const addAttachments = async () => {
  if (uploading.value) return;
  uploading.value = true;

  try {
    const files = [...newFiles.value];
    if (!files.length) return;
    if (files.some((f) => f.size > 1048576)) throw new Error("1MB üstü dosya var");

    const attachments = files.map((f) => ({
      path: `tickets/${id.value}/${crypto.randomUUID()}-${safeName(f.name)}`,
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

    if (ticket.value) {
      const current = ticket.value.attachments || [];
      const currentAttachmentCount = Number(ticket.value.attachment_count ?? current.length);
      updateTicket({
        attachments: [...current, ...optimistic],
        attachment_count: currentAttachmentCount + optimistic.length,
      });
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

    if (ticket.value) {
      const current = ticket.value.attachments || [];
      const byPath = new Map((res.attachments || []).map((a: any) => [a.path, a]));
      updateTicket({ attachments: current.map((a: any) => byPath.get(a.path) ?? a) });
    }
  } finally {
    uploading.value = false;
  }
};

const removeAttachment = async (attachmentId: string) => {
  if (!confirm("Dosyayı silmek istiyor musun?")) return;
  if (ticket.value) {
    const currentAttachments = ticket.value.attachments || [];
    const nextAttachments = removeById(currentAttachments, attachmentId);
    const currentAttachmentCount = Number(ticket.value.attachment_count ?? currentAttachments.length);
    const removed = Math.max(0, currentAttachments.length - nextAttachments.length);
    updateTicket({
      attachments: nextAttachments,
      attachment_count: Math.max(0, currentAttachmentCount - removed),
    });
  }
  await $fetch(`${url.value}/attachments/${attachmentId}`, { method: "DELETE" });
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

  if (current?.data) current.data.message = to;
  pushEvent("comment_updated", { commentId, from, updatedAt: nowIso() }, "comment-updated");

  cancelEdit();

  await $fetch(`${url.value}/comment/${commentId}`, {
    method: "PATCH",
    body: { body: to },
  });
};

const deleteComment = async (id: string) => {
  if (!confirm("Yorumu silmek istiyor musun?")) return;
  const targetId = String(id);
  if (ticket.value) {
    const nextTimeline = (ticket.value.timeline || []).filter((x: any) => {
      if (x.type !== "comment") return true;
      const commentId = x.data?.commentId ?? x.id;
      return String(commentId) !== targetId && String(x.id) !== targetId;
    });

    const nextAttachments = { ...(ticket.value.comment_attachments || {}) };
    if (nextAttachments[id]) delete nextAttachments[id];
    if (nextAttachments[targetId]) delete nextAttachments[targetId];

    const currentCommentCount = Number(ticket.value.comment_count ?? 0);
    updateTicket({
      timeline: nextTimeline,
      comment_attachments: nextAttachments,
      comment_count: currentCommentCount > 0 ? currentCommentCount - 1 : 0,
    });
  }
  if (commentKeyMap.value[id]) delete commentKeyMap.value[id];
  if (commentKeyMap.value[targetId]) delete commentKeyMap.value[targetId];

  await $fetch(`${url.value}/comment/${id}`, { method: "DELETE" });
};

const removeAttachmentFromMap = (map: Record<string, any[]>, key: string, id: string) => {
  const next = { ...(map || {}) };
  if (!next[key]) return map;
  next[key] = (next[key] || []).filter((x: any) => x.id !== id);
  return next;
};

const deleteCommentAttachment = async (attachment: any, commentId: string) => {
  if (!confirm("Dosyayı silmek istiyor musun?")) return;
  const isLocal = !attachment?.path || String(attachment?.id || "").startsWith("local-");
  if (attachment?.url) URL.revokeObjectURL(attachment.url);
  if (ticket.value?.comment_attachments?.[commentId]) {
    updateTicket({ comment_attachments: removeAttachmentFromMap(ticket.value.comment_attachments, commentId, attachment.id) });
  }

  if (!isLocal) {
    await $fetch(`${url.value}/comment/${commentId}/${attachment.id}`, { method: "DELETE" });
  }
};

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

const commentUpdatedMap = computed(() => {
  const map: Record<string, { from?: string; updatedAt?: string }> = {};
  const tl = ticket.value?.timeline ?? [];

  for (const item of tl) {
    if (item.type !== "comment_updated") continue;
    const commentId = item.data?.commentId;
    if (!commentId) continue;

    const next = {
      from: item.data?.from ?? "",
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

const startEditDescription = () => {
  editDescription.value = ticket.value?.description ?? "";
  isEditingDescription.value = true;
};

const cancelEditDescription = () => {
  isEditingDescription.value = false;
  editDescription.value = ticket.value?.description ?? "";
};

const saveDescription = async () => {
  const from = ticket.value?.description ?? null;
  const to = editDescription.value;

  updateTicket({ description: to });
  pushEvent("updated", { description: { from } }, "description");

  isEditingDescription.value = false;
  await patchTicket({ description: to });
};

const descriptionUpdated = computed(() => {
  const evs = ticket.value?.timeline ?? [];
  let last: { from?: string | null; updatedAt?: string } | null = null;

  for (const ev of evs) {
    if (ev.type !== "updated") continue;
    const d = ev.data?.description;
    if (!d) continue;

    last = {
      from: d.from ?? null,
      updatedAt: ev.created_at ?? "",
    };
  }

  return last;
});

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

const sendFeedback = () => {
  window.open("mailto:zckhtln@icloud.com?subject=Raysdesk%20Geri%20Bildirim&body=Geri%20bildiriminizi%20buraya%20yazabilirsiniz.", "_blank");
};

const deleteTicket = () => {
  if (!confirm("Talebi silmek istiyor musun?")) return;
};
</script>

<template>
  <main class="bg-desert-storm-50 flex-1 overflow-auto bg-size-[12px_12px]">
    <Transition name="page" mode="out-in">
      <div v-if="pending" key="loading" class="flex h-full items-center justify-center">
        <AppSpinner class="size-5 text-black/40" />
      </div>
      <div v-else-if="!ticket" key="empty" class="flex h-full flex-col items-center justify-between px-6 py-10 text-center">
        <div />

        <div class="flex max-w-sm flex-col items-center gap-4">
          <img src="/eye.png" alt="Raysdesk" class="size-24 rounded-full object-cover" />

          <div class="space-y-2">
            <p class="text-xl font-semibold tracking-tight text-zinc-900">Skarp Web</p>
            <p class="leading-6 text-black/55">Talepleri yönetin, öncelikleri belirleyin, ekip akışını düzenleyin.</p>
          </div>
        </div>

        <div class="flex items-center gap-2 text-xs text-black/35">
          <UIcon name="i-akar-icons-lock-on" />
          <p class="mt-0.5">Talepleriniz, ekip içinde güvenli şekilde görüntülenir.</p>
        </div>
      </div>
      <div v-else key="detail" class="mx-auto max-w-4xl space-y-5 py-6">
        <!-- Header -->
        <header class="flex flex-1 flex-col">
          <UInput
            v-model="editTitle"
            variant="none"
            size="xl"
            class="flex-1 bg-transparent px-6 font-semibold tracking-tight outline-none"
            @update:model-value="queueTitleSave"
            @focus="isTitleFocused = true"
            @blur="
              isTitleFocused = false;
              saveTitleNow();
            " />
          <div class="flex gap-2 px-9">
            <p
              class="inline-flex items-center gap-1.5 rounded-full border px-1.5 py-1 text-white"
              :class="
                ticket.status === 'closed'
                  ? 'border-purple-700 bg-purple-600'
                  : ticket.status === 'resolved'
                    ? 'border-emerald-700 bg-emerald-600'
                    : ticket.status === 'in_progress'
                      ? 'border-amber-700 bg-amber-600'
                      : 'border-green-700 bg-green-600'
              ">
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
                class="size-2.5 rounded-full" />
              <span class="relative top-px text-[11px] font-semibold tracking-wide">{{ labelStatus(ticket.status) }}</span>
            </p>
            <p
              class="inline-flex items-center rounded-full border px-2 py-1 pl-2.5"
              :class="
                ticket.priority === 'urgent'
                  ? 'border-red-500 bg-red-200 text-red-700'
                  : ticket.priority === 'high'
                    ? 'border-orange-500 bg-orange-200 text-orange-700'
                    : ticket.priority === 'medium'
                      ? 'border-blue-500 bg-blue-200 text-blue-700'
                      : 'border-slate-500 bg-slate-200 text-slate-700'
              ">
              <span class="relative top-px text-[11px] font-semibold tracking-wide">{{ labelPriority(ticket.priority) }}</span>
            </p>
          </div>
        </header>
        <!-- Content -->
        <div class="flex space-x-9">
          <main class="w-5/7 space-y-6">
            <section>
              <!-- Comment -->
              <article class="flex space-x-3">
                <AppAvatar
                  :path="ticket.created_by_user?.avatar_path"
                  :name="`${ticket.created_by_user?.first_name ?? ''} ${ticket.created_by_user?.last_name ?? ''}`.trim()"
                  size="xs"
                  class="mt-2" />
                <div class="flex-1 overflow-auto rounded-lg border border-black/15 bg-white">
                  <header class="flex items-center justify-between gap-2 border-b border-black/10 bg-black/5 px-3 py-2">
                    <p class="space-x-2">
                      <span class="font-semibold">{{ ticket.created_by_user?.first_name }} {{ ticket.created_by_user?.last_name }}</span>
                      <span class="text-black/40">
                        <NuxtTime locale="tr-TR" :datetime="ticket.created_at" relative />
                        <span v-if="descriptionUpdated?.from"> • </span>
                        <UPopover mode="hover" v-if="descriptionUpdated?.from">
                          <template #content>
                            <div class="w-64 space-y-1 p-3 text-[11px]">
                              <p class="whitespace-pre-wrap">{{ descriptionUpdated?.from }}</p>
                              <NuxtTime v-if="descriptionUpdated?.updatedAt" locale="tr-TR" class="text-black/40" :datetime="descriptionUpdated?.updatedAt" relative />
                            </div>
                          </template>
                          <span class="cursor-pointer underline">düzenlendi</span>
                        </UPopover>
                      </span>
                    </p>
                    <UDropdownMenu :items="descriptionMenuItems" :content="{ align: 'end', side: 'bottom', sideOffset: 6 }" size="xs">
                      <UButton icon="i-akar-icons-more-horizontal" class="cursor-pointer" variant="ghost" color="neutral" size="xs" />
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
                      <p class="p-3 whitespace-pre-wrap">{{ ticket.description }}</p>
                    </template>
                  </div>
                </div>
              </article>
              <!-- Timeline  -->
              <TransitionGroup name="timeline" tag="div">
                <div v-for="(item, i) in ticket.timeline.filter((x: any) => !['comment_updated', 'updated'].includes(x.type))" :key="timelineKey(item)">
                  <div v-if="i !== ticket.timeline.length" class="h-5 w-px border-r border-black/15 pl-16"></div>
                  <!-- Comment -->
                  <article v-if="item.type === `comment`" class="flex space-x-3">
                    <AppAvatar
                      :path="ticket.user_map?.[item.actor_id]?.avatar_path"
                      :name="`${ticket.user_map?.[item.actor_id]?.first_name ?? ''} ${ticket.user_map?.[item.actor_id]?.last_name ?? ''}`.trim()"
                      size="xs"
                      class="mt-2" />

                    <div class="flex-1 overflow-auto rounded-lg border border-black/15 bg-white">
                      <header class="flex items-center justify-between gap-2 border-b border-black/10 bg-black/5 px-3 py-2">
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
                                    relative />
                                </div>
                              </template>
                              <span class="cursor-pointer underline">düzenlendi</span>
                            </UPopover>
                          </span>
                        </p>

                        <UDropdownMenu :items="commentMenuItems(item.data.commentId, item.data.message)" :content="{ align: 'end', side: 'bottom', sideOffset: 6 }" size="xs">
                          <UButton icon="i-akar-icons-more-horizontal" class="cursor-pointer" variant="ghost" color="neutral" size="xs" />
                        </UDropdownMenu>
                      </header>

                      <div v-if="editingId === item.data.commentId">
                        <UTextarea v-model="editingBody" autoresize :rows="1" size="xs" class="w-full" variant="none" :ui="{ base: 'p-3' }" />
                        <div class="flex justify-end gap-2 p-3 pt-0">
                          <button class="underline" @click="cancelEdit">İptal</button>
                          <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" @click="saveEdit(item.data.commentId)">Kaydet</button>
                        </div>
                      </div>

                      <div v-else class="p-3 whitespace-pre-wrap">
                        {{ item.data.message }}

                        <!-- yorum dosyaları -->
                        <div v-if="ticket.comment_attachments?.[item.data.commentId]?.length" class="mt-3 flex flex-wrap gap-2">
                          <a
                            :href="downloadUrl(f)"
                            target="_blank"
                            rel="noreferrer"
                            v-for="f in ticket.comment_attachments[item.data.commentId]"
                            :key="f.id"
                            class="flex items-center gap-2 rounded-full border border-black/15 px-1.5 py-1 pl-2 transition hover:bg-black/5">
                            <span class="inline-flex items-center gap-1">
                              <UIcon name="i-akar-icons-file" class="size-2.5" />
                              <span class="mt-px max-w-80 truncate text-[11px]">
                                {{ f.name }}
                              </span>
                            </span>
                            <button
                              type="button"
                              @click.stop.prevent="deleteCommentAttachment(f, item.data.commentId)"
                              class="flex size-3.5 cursor-pointer items-center justify-center rounded-full bg-black/10 transition hover:bg-black/15">
                              <UIcon class="size-2.5 text-black/40" name="i-akar-icons-x-small" />
                            </button>
                          </a>
                        </div>
                      </div>
                    </div>
                  </article>
                  <!-- Status -->
                  <div v-if="item.type === `status_changed`" class="ml-13.5 inline-flex items-center gap-1.5 py-0.5 text-[11px]">
                    <div
                      class="flex size-5 items-center justify-center rounded-full"
                      :class="
                        item.data?.to === 'closed'
                          ? 'bg-purple-600'
                          : item.data?.to === 'resolved'
                            ? 'bg-emerald-600'
                            : item.data?.to === 'in_progress'
                              ? 'bg-amber-600'
                              : 'bg-green-600'
                      ">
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
                        class="size-3 text-white" />
                    </div>
                    <span class="font-bold"> {{ ticket.user_map?.[item.actor_id]?.first_name }} </span> durumu
                    <UTooltip :delay-duration="0">
                      <template #content>
                        <NuxtTime locale="tr-TR" :datetime="item.created_at" relative />
                      </template>
                      <span class="cursor-pointer font-semibold underline">{{ labelStatus(item.data.to) }}</span>
                    </UTooltip>
                    olarak güncelledi
                  </div>
                  <!-- Assignee -->
                  <div v-if="item.type === `assignee_changed`" class="ml-13.5 inline-flex items-center gap-1.5 py-0.5 text-[11px]">
                    <div class="flex size-5 items-center justify-center rounded-full bg-black/15"><UIcon name="i-akar-icons-person" class="size-3 text-black/50" /></div>
                    <span class="font-bold"> {{ ticket.user_map?.[item.actor_id]?.first_name }} </span> sorumluyu
                    <UTooltip :delay-duration="0">
                      <template #content>
                        <NuxtTime locale="tr-TR" :datetime="item.created_at" relative />
                      </template>
                      <span class="cursor-pointer font-semibold underline">{{ ticket.user_map?.[item.data.to]?.first_name }} {{ ticket.user_map?.[item.data.to]?.last_name }}</span>
                    </UTooltip>
                    olarak güncelledi
                  </div>
                  <!-- Priority -->
                  <div v-if="item.type === `priority_changed`" class="ml-13.5 inline-flex items-center gap-1.5 py-0.5 text-[11px]">
                    <div class="flex size-5 items-center justify-center rounded-full bg-black/15"><UIcon name="i-akar-icons-pointing-up" class="size-3 text-black/50" /></div>
                    <span class="font-bold"> {{ ticket.user_map?.[item.actor_id]?.first_name }} </span> önceliği
                    <p
                      class="inline-flex items-center rounded-full border px-1.5 py-px"
                      :class="
                        item.data?.to === 'urgent'
                          ? 'border-red-500 bg-red-200 text-red-700'
                          : item.data?.to === 'high'
                            ? 'border-orange-500 bg-orange-200 text-orange-700'
                            : item.data?.to === 'medium'
                              ? 'border-blue-500 bg-blue-200 text-blue-700'
                              : 'border-slate-500 bg-slate-200 text-slate-700'
                      ">
                      <UTooltip :delay-duration="0">
                        <template #content>
                          <NuxtTime locale="tr-TR" :datetime="item.created_at" relative />
                        </template>
                        <span class="relative top-px cursor-pointer text-[10px] font-semibold tracking-wide"> {{ labelPriority(item.data.to) }}</span>
                      </UTooltip>
                    </p>
                    olarak güncelledi
                  </div>
                </div>
              </TransitionGroup>
            </section>
            <!-- Add Comment -->
            <section class="flex space-x-3">
              <AppAvatar :path="me?.avatar_path" :name="`${me?.first_name ?? ''} ${me?.last_name ?? ''}`.trim()" size="xs" class="mt-2" />
              <div class="flex flex-1 flex-col space-y-2 pt-3.5">
                <p class="font-semibold">Yorum yaz</p>

                <div class="overflow-auto rounded-lg border border-black/15 bg-white p-3">
                  <UTextarea
                    v-model="comment"
                    placeholder="ek bilgi, güncelleme veya not paylaşın..."
                    :rows="3"
                    autoresize
                    size="xs"
                    variant="none"
                    :ui="{ base: 'p-0 placeholder:text-black/30' }"
                    class="w-full" />
                  <div class="mt-1.5 flex items-end">
                    <!-- Seçilen yorum dosyaları -->
                    <div class="w-full flex-1 space-y-2 text-black/60">
                      <div class="flex flex-wrap gap-2">
                        <div
                          v-for="(f, i) in commentFiles"
                          :key="`${f.name}-${f.size}-${i}`"
                          class="flex items-center gap-2 rounded-full border border-black/15 px-1.5 py-1 pl-2 transition hover:bg-black/5">
                          <span class="inline-flex items-center gap-1">
                            <UIcon name="i-akar-icons-file" class="size-2.5" />
                            <span class="mt-px max-w-60 truncate text-[11px]">
                              {{ f.name }}
                            </span>
                            <span v-if="f.size > 1048576" class="truncate text-[11px] text-red-600">(1MB üstü)</span>
                          </span>
                          <button
                            type="button"
                            @click.stop.prevent="removeSelectedCommentFile(i)"
                            class="flex size-3.5 cursor-pointer items-center justify-center rounded-full bg-black/10 transition hover:bg-black/15">
                            <UIcon class="size-2.5 text-black/40" name="i-akar-icons-x-small" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <div class="flex items-center justify-end space-x-4">
                      <label class="cursor-pointer">
                        <UIcon name="i-akar-icons-attach" class="mt-1.5 size-4 text-black/50 hover:text-black" />
                        <input type="file" multiple class="hidden" @change="onCommentFiles" />
                      </label>
                      <UButton
                        icon="i-akar-icons-arrow-up"
                        size="sm"
                        :disabled="commentUploading || commentFiles.some((f) => f.size > 1048576) || !comment.trim().length"
                        :loading="commentUploading"
                        loading-icon="i-akar-icons-arrow-clockwise"
                        @click="addComment"
                        class="cursor-pointer rounded-full"></UButton>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </main>
          <aside class="sticky top-6 flex w-2/7 flex-col self-start">
            <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 pb-3">
              <h2 class="font-semibold">Sorumlu</h2>
              <dd>
                <select v-model="assigneeModel" class="bg-black/10 outline-none">
                  <option v-for="u in users" :key="u.auth_user_id" :value="u.auth_user_id">{{ u.first_name }} {{ u.last_name }}</option>
                </select>
              </dd>

              <h2 class="font-semibold">Durum</h2>
              <dd>
                <select v-model="statusModel" class="bg-black/10 outline-none">
                  <option v-for="[value] in Object.entries(S)" :key="value" :value="value">{{ labelStatus(value) }}</option>
                </select>
              </dd>

              <h2 class="font-semibold">Öncelik</h2>
              <dd>
                <select v-model="priorityModel" class="bg-black/10 outline-none">
                  <option v-for="[value] in Object.entries(P)" :key="value" :value="value">{{ labelPriority(value) }}</option>
                </select>
              </dd>
            </dl>
            <!-- Attachments -->
            <section v-if="ticket?.attachments?.length || newFiles.length" class="flex flex-col border-t border-black/10 py-3">
              <h2 class="mb-2 font-semibold">Ekler</h2>
              <!-- existing files -->
              <div v-if="ticket?.attachments?.length" class="flex flex-wrap gap-2" :class="newFiles.length ? 'mb-2' : ''">
                <div
                  v-for="f in ticket.attachments"
                  :key="f.id"
                  class="flex items-center gap-2 truncate rounded-full border border-black/15 px-1.5 py-1 pl-2 transition hover:bg-black/5">
                  <a class="inline-flex items-center gap-2 truncate" :href="downloadUrl(f)" target="_blank" rel="noreferrer" @click.stop>
                    <UIcon name="i-akar-icons-file" class="size-2.5 shrink-0" />
                    <p class="inline-flex items-center gap-1 truncate text-[11px]">
                      <span class="mt-px truncate">{{ f.name }}</span>
                    </p>
                  </a>

                  <button
                    type="button"
                    @click.stop.prevent="removeAttachment(f.id)"
                    class="flex size-3.5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/10 transition hover:bg-black/15"
                    aria-label="Eki sil"
                    title="Sil">
                    <UIcon class="size-2.5 text-black/40" name="i-akar-icons-x-small" />
                  </button>
                </div>
              </div>
              <!-- new files -->
              <div v-if="newFiles.length" class="flex flex-wrap gap-2">
                <div
                  v-for="(f, i) in newFiles"
                  :key="`${f.name}-${f.size}-${i}`"
                  class="flex items-center gap-2 truncate rounded-full border border-black/15 px-1.5 py-1 pl-2 text-black/60 transition hover:bg-black/5">
                  <div class="inline-flex items-center gap-2 truncate">
                    <UIcon name="i-akar-icons-file" class="size-2.5 shrink-0" />
                    <p class="inline-flex items-center gap-1 truncate text-[11px]">
                      <span class="mt-px truncate">{{ f.name }}</span>
                      <span v-if="f.size > 1048576" class="text-red-600">1MB üstü</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    @click.stop.prevent="removeSelectedFile(i)"
                    class="flex size-3.5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/10 transition hover:bg-black/15">
                    <UIcon class="size-2.5 text-black/40" name="i-akar-icons-x-small" />
                  </button>
                </div>
                <div class="mt-2 flex w-full justify-end gap-2">
                  <button class="underline" @click="clearSelected">Temizle</button>
                  <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" :disabled="uploading || newFiles.some((f) => f.size > 1048576)" @click="addAttachments">
                    {{ uploading ? "Yükleniyor..." : "Yükle" }}
                  </button>
                </div>
              </div>
            </section>
            <!-- Read by -->
            <section v-if="ticket?.ticket_seen_by?.length" class="flex flex-col border-t border-black/10 py-3">
              <h2 class="mb-2 font-semibold">{{ ticket.ticket_seen_by.length }} Görüntüleme</h2>
              <div class="flex flex-wrap items-center gap-2">
                <UPopover mode="hover" v-for="x in ticket.ticket_seen_by" :key="x.user.auth_user_id">
                  <template #content>
                    <div class="flex items-center gap-2 px-3 py-2.5 text-[11px]">
                      <AppAvatar :path="x.user.avatar_path" :name="`${x.user.first_name ?? ''} ${x.user.last_name ?? ''}`.trim()" size="sm" />
                      <div class="flex-1">
                        <p class="leading-tight font-medium text-black/90">{{ x.user.first_name }} {{ x.user.last_name }}</p>
                        <div class="flex items-center gap-1.5 text-[10px] text-black/45">
                          <span class="inline-block size-2 rounded-full bg-emerald-500/70" />
                          <NuxtTime locale="tr-TR" :datetime="x.seen_at" relative class="mt-0.5" />
                        </div>
                      </div>
                    </div>
                  </template>
                  <AppAvatar :path="x.user.avatar_path" :name="`${x.user.first_name ?? ''} ${x.user.last_name ?? ''}`.trim()" size="xs" class="cursor-pointer" />
                </UPopover>
              </div>
            </section>
            <section class="flex flex-col space-y-2.5 border-t border-black/10 py-3">
              <label class="inline-flex cursor-pointer space-x-2 hover:underline">
                <UIcon name="i-akar-icons-attach" class="size-3" />
                <span>Dosya ekle</span>
                <input type="file" multiple class="hidden" @change="onNewFiles" />
              </label>
              <button class="inline-flex cursor-pointer space-x-2 hover:underline" @click="sendFeedback">
                <UIcon name="i-akar-icons-heart" class="size-3" />
                <span>Geri Bildirim</span>
              </button>
              <button class="inline-flex cursor-pointer space-x-2 text-red-600 hover:underline" @click="deleteTicket">
                <UIcon name="i-akar-icons-trash-can" class="size-3" />
                <span>Talebi Sil</span>
              </button>
            </section>
          </aside>
        </div>
      </div>
    </Transition>
  </main>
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
