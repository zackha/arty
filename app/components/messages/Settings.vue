<script setup lang="ts">
const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ "update:modelValue": [value: boolean] }>();

const { me, activeUsers: users } = useWorkspace();
const { removeFromBucket, uploadChatThreadIcon, getPublicUrl } = useFileStorage();
const { activeId, activeThread, meId, threads, threadTitle, userName, threadIconSrc, isGroup, patchThread, removeThread } = useMessages();

// ── State ──────────────────────────────────────────────────────────────
const title = ref("");
const search = ref("");
const iconFile = ref<File | null>(null);
const iconRemoved = ref(false);
const iconPreview = ref("");
const ids = ref<string[]>([]);
let titleTimer: ReturnType<typeof setTimeout> | null = null;

// ── Computed ───────────────────────────────────────────────────────────
const canManage = computed(() => activeThread.value?.created_by === meId.value);
const idSet = computed(() => new Set(ids.value));
const members = computed(() => users.value.filter((u) => idSet.value.has(u.auth_user_id)));
const addable = computed(() => users.value.filter((u) => !idSet.value.has(u.auth_user_id)));
const filteredAddable = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return addable.value;
  return addable.value.filter((u) => userName(u).toLowerCase().includes(q));
});
const iconSrc = computed(() => iconPreview.value || threadIconSrc(activeThread.value) || getPublicUrl(ICON_BUCKET, activeThread.value?.icon_path));

// ── Helpers ────────────────────────────────────────────────────────────
const fail = (error: unknown) => {
  const e = error as { data?: { statusMessage?: string; message?: string }; statusMessage?: string; message?: string } | null;
  push.error(e?.data?.statusMessage || e?.data?.message || e?.statusMessage || e?.message || "Bir hata oluştu.");
};

// ── Reset on open ──────────────────────────────────────────────────────
watch(
  () => props.modelValue,
  (open) => {
    if (!open) return;
    title.value = activeThread.value?.title ?? "";
    search.value = "";
    iconFile.value = null;
    iconRemoved.value = false;
    if (iconPreview.value) URL.revokeObjectURL(iconPreview.value);
    iconPreview.value = "";
    ids.value = [meId.value, ...(activeThread.value?.participant_user_ids ?? [])].filter(Boolean);
  },
  { immediate: true },
);

// ── Icon ───────────────────────────────────────────────────────────────
const onIconSelect = (file: File) => {
  if (iconPreview.value) URL.revokeObjectURL(iconPreview.value);
  iconFile.value = file;
  iconRemoved.value = false;
  iconPreview.value = URL.createObjectURL(file);
};

const onIconRemove = () => {
  if (iconPreview.value) URL.revokeObjectURL(iconPreview.value);
  iconPreview.value = "";
  iconFile.value = null;
  iconRemoved.value = true;
};

// Sequence counter so a fast re-pick supersedes the in-flight save.
// On supersede we delete the now-orphan upload so storage doesn't leak.
let iconSeq = 0;

watch([iconFile, iconRemoved], async () => {
  const threadId = activeId.value;
  if (!props.modelValue || !threadId || !isGroup(activeThread.value)) return;
  if (!iconFile.value && !iconRemoved.value) return;

  const seq = ++iconSeq;
  const prevIcon = activeThread.value?.icon_path ?? null;
  const fileToUpload = iconFile.value;
  let nextIcon: string | null = null;

  try {
    nextIcon = fileToUpload && me.value?.org_id ? await uploadChatThreadIcon(me.value.org_id, fileToUpload, threadId) : null;
    if (seq !== iconSeq) {
      // Superseded by a newer pick — drop our just-uploaded file
      if (nextIcon) await removeFromBucket(ICON_BUCKET, [nextIcon]).catch(() => {});
      return;
    }
    patchThread(threadId, { icon_path: nextIcon });
    await $fetch(`/api/chat/threads/${threadId}`, { method: "PATCH", body: { iconPath: nextIcon } });
    if (prevIcon && prevIcon !== nextIcon) await removeFromBucket(ICON_BUCKET, [prevIcon]).catch(() => {});
    if (iconFile.value === fileToUpload) iconFile.value = null;
    iconRemoved.value = false;
  } catch (error) {
    if (seq === iconSeq) patchThread(threadId, { icon_path: prevIcon });
    if (nextIcon && nextIcon !== prevIcon) await removeFromBucket(ICON_BUCKET, [nextIcon]).catch(() => {});
    fail(error);
  }
});

// ── Title ──────────────────────────────────────────────────────────────
const saveTitle = async () => {
  const threadId = activeId.value;
  if (!threadId || !isGroup(activeThread.value)) return;
  const next = title.value.trim() || null;
  const prev = activeThread.value?.title ?? null;
  const prevDisplay = activeThread.value?.display_title ?? "Sohbet";
  if (next === prev) return;
  patchThread(threadId, { title: next, display_title: next ?? "Sohbet" });
  try {
    await $fetch(`/api/chat/threads/${threadId}`, { method: "PATCH", body: { title: next } });
  } catch (error) {
    patchThread(threadId, { title: prev, display_title: prevDisplay });
    title.value = prev ?? "";
    fail(error);
  }
};

const queueSaveTitle = () => {
  if (titleTimer) clearTimeout(titleTimer);
  titleTimer = setTimeout(saveTitle, 300);
};

// ── Participants ───────────────────────────────────────────────────────
const updateParticipants = async (next: string[], request: () => Promise<void>) => {
  const threadId = activeId.value;
  if (!threadId) return;
  const prev = [...ids.value];
  ids.value = next;
  patchThread(threadId, { participant_user_ids: next.filter((id) => id !== meId.value) });
  try {
    await request();
  } catch (error) {
    ids.value = prev;
    patchThread(threadId, { participant_user_ids: prev.filter((id) => id !== meId.value) });
    fail(error);
  }
};

const addUser = (userId: string) => {
  if (idSet.value.has(userId)) return;
  void updateParticipants([...ids.value, userId], async () => {
    await $fetch(`/api/chat/threads/${activeId.value}/participants`, { method: "POST", body: { userId } });
  });
};

const removeUser = (userId: string) => {
  if (!canManage.value || userId === meId.value) return;
  void updateParticipants(
    ids.value.filter((id) => id !== userId),
    async () => {
      await $fetch(`/api/chat/threads/${activeId.value}/participants/${userId}`, { method: "DELETE" });
    },
  );
};

const { confirm } = useConfirm();

const leaveGroup = async () => {
  const threadId = activeId.value;
  if (!threadId) return;
  if (!(await confirm({ title: "Gruptan ayrılmak istiyor musun?", confirmText: "Ayrıl", tone: "danger" }))) return;
  const prevThread = threads.value.find((t) => t.id === threadId);
  removeThread(threadId);
  emit("update:modelValue", false);
  try {
    await $fetch(`/api/chat/threads/${threadId}/participants/${meId.value}`, { method: "DELETE" });
  } catch (error) {
    if (prevThread) {
      threads.value = [...threads.value, prevThread];
      activeId.value = threadId;
    }
    fail(error);
  }
};

onBeforeUnmount(() => {
  if (titleTimer) clearTimeout(titleTimer);
  if (iconPreview.value) URL.revokeObjectURL(iconPreview.value);
});
</script>

<template>
  <UModal :open="modelValue" title="Grup Ayarları" description="Grup bilgilerini ve üyeleri yönetin" :ui="{ content: 'max-w-xs' }" @update:open="emit('update:modelValue', $event)">
    <template #content>
      <section v-if="activeThread" class="flex max-h-[85vh] flex-col gap-4 p-5">
        <header class="flex shrink-0 items-center justify-between">
          <p class="font-semibold">Grup Ayarları</p>
          <UButton icon="i-lucide-x" color="neutral" variant="ghost" aria-label="Kapat" @click="emit('update:modelValue', false)" />
        </header>

        <div class="flex shrink-0 flex-col items-center">
          <UiImageUploadField
            v-if="canManage"
            :preview-url="iconSrc"
            preview-alt="Grup ikonu"
            select-label="İkon seç"
            remove-label="İkonu kaldır"
            @select="onIconSelect"
            @remove="onIconRemove">
            <template #preview>
              <UiAvatar :src="iconSrc" :name="threadTitle(activeThread)" size="xl" class="size-20 shadow-xl" />
            </template>
          </UiImageUploadField>
          <UiAvatar v-else :src="iconSrc" :name="threadTitle(activeThread)" size="xl" class="size-20 shadow-xl" />
        </div>

        <input
          v-if="canManage"
          v-model="title"
          class="h-11 w-full shrink-0 rounded-full border border-black/10 bg-white px-3 transition outline-none focus:border-black/20 focus:shadow"
          placeholder="Grup adı"
          @input="queueSaveTitle"
          @blur="saveTitle"
          @keydown.enter.prevent="saveTitle" />
        <p v-else class="shrink-0 text-center text-base">{{ threadTitle(activeThread) }}</p>

        <div class="flex min-h-0 flex-1 flex-col gap-2 rounded-2xl bg-black/5 p-2">
          <div v-if="canManage" class="relative shrink-0">
            <UIcon name="i-lucide-search" class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-black/35" />
            <input
              v-model="search"
              class="h-9 w-full rounded-xl border border-black/8 bg-white py-2 pr-3 pl-9 text-sm transition outline-none focus:border-black/20 focus:shadow"
              placeholder="Kullanıcı ara..." />
          </div>

          <div class="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
            <template v-if="canManage">
              <p v-if="filteredAddable.length === 0 && search" class="py-2 text-center text-sm text-black/40">Kullanıcı bulunamadı</p>
              <label
                v-for="user in filteredAddable"
                :key="`add-${user.auth_user_id}`"
                class="flex cursor-pointer items-center justify-between gap-3 rounded-xl p-3 select-none hover:bg-white/70"
                @click="addUser(user.auth_user_id)">
                <div class="flex min-w-0 items-center gap-3">
                  <UiAvatar :path="user.avatar_path" :name="userName(user)" size="sm" />
                  <div class="min-w-0 flex-1">
                    <div class="truncate text-sm font-medium">{{ userName(user) }}</div>
                    <div v-if="user.description" class="truncate text-xs text-black/40">{{ user.description }}</div>
                  </div>
                </div>
                <div class="flex size-5 shrink-0 items-center justify-center rounded-full border border-black/12 bg-white text-transparent">
                  <UIcon name="i-lucide-check" class="size-3" />
                </div>
              </label>
            </template>

            <div
              v-for="user in members"
              :key="user.auth_user_id"
              class="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-black/15 select-none ring-inset"
              @click="user.auth_user_id === meId ? leaveGroup() : removeUser(user.auth_user_id)">
              <div class="flex min-w-0 items-center gap-3">
                <UiAvatar :path="user.avatar_path" :name="userName(user)" size="sm" />
                <div class="min-w-0 flex-1">
                  <div class="truncate text-sm font-medium">{{ userName(user) }}</div>
                  <div class="truncate text-xs text-black/40">{{ user.auth_user_id === meId ? "Sen" : user.description || "Üye" }}</div>
                </div>
              </div>
              <div
                v-if="canManage && user.auth_user_id !== meId"
                class="flex size-5 shrink-0 items-center justify-center rounded-full border border-black/15 bg-red-500 text-white">
                <UIcon name="i-lucide-minus" class="size-3" />
              </div>
              <span v-else-if="user.auth_user_id === meId && isGroup(activeThread)" class="text-xs text-black/45"> Gruptan ayrıl </span>
            </div>
          </div>
        </div>
      </section>
    </template>
  </UModal>
</template>
