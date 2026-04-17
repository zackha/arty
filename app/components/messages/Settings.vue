<script setup lang="ts">
const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ (e: "update:modelValue", value: boolean): void }>();

const { me, users } = useWorkspace();
const { removeFromBucket, uploadChatThreadIcon, getPublicUrl } = useFileStorage();
const { activeId, activeThread, meId, iconBucket, title, name, groupIconSrc, isGroupThread, patchThread, removeThreadState } = useMessages();

const settingsTitle = ref("");
const settingsIcon = ref<File | null>(null);
const settingsIconRemoved = ref(false);
const settingsIconPreviewUrl = ref("");
const ids = ref<string[]>([]);
let titleTimer: ReturnType<typeof setTimeout> | null = null;

const settingsIconDisplaySrc = computed(() => settingsIconPreviewUrl.value || groupIconSrc(activeThread.value) || getPublicUrl(iconBucket, activeThread.value?.icon_path));

const onSettingsIconChange = (file: File) => {
  if (settingsIconPreviewUrl.value) URL.revokeObjectURL(settingsIconPreviewUrl.value);
  settingsIcon.value = file;
  settingsIconRemoved.value = false;
  settingsIconPreviewUrl.value = URL.createObjectURL(file);
};

const markSettingsIconForRemoval = () => {
  if (settingsIconPreviewUrl.value) URL.revokeObjectURL(settingsIconPreviewUrl.value);
  settingsIconPreviewUrl.value = "";
  settingsIcon.value = null;
  settingsIconRemoved.value = true;
};

const fail = (error: any) => push.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");
const canManage = computed(() => activeThread.value?.created_by === meId.value);
const idSet = computed(() => new Set(ids.value));
const members = computed(() => users.value.filter((user: WorkspaceUser) => idSet.value.has(user.auth_user_id)));
const availableUsers = computed(() => users.value.filter((user: WorkspaceUser) => canManage.value && !idSet.value.has(user.auth_user_id)));

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return;
    settingsTitle.value = activeThread.value?.title || "";
    settingsIcon.value = null;
    settingsIconRemoved.value = false;
    if (settingsIconPreviewUrl.value) URL.revokeObjectURL(settingsIconPreviewUrl.value);
    settingsIconPreviewUrl.value = "";
    ids.value = [meId.value, ...(activeThread.value?.participant_user_ids ?? [])].filter(Boolean);
  },
  { immediate: true },
);

const patchParticipants = (threadId: string, next: string[]) => {
  ids.value = next;
  patchThread(threadId, { participant_user_ids: next.filter((id) => id !== meId.value) });
};

const saveTitle = async () => {
  const threadId = activeId.value;
  if (!threadId || !isGroupThread(activeThread.value)) return;

  const nextTitle = settingsTitle.value.trim() || null;
  const prevTitle = activeThread.value?.title || null;
  const prevDisplay = activeThread.value?.display_title || "Sohbet";
  if (nextTitle === prevTitle) return;

  patchThread(threadId, { title: nextTitle, display_title: nextTitle || "Sohbet" });

  try {
    await $fetch<void>(`/api/chat/threads/${threadId}`, { method: "PATCH", body: { title: nextTitle } });
  } catch (error) {
    patchThread(threadId, { title: prevTitle, display_title: prevDisplay });
    settingsTitle.value = prevTitle || "";
    fail(error);
  }
};

const queueSaveTitle = () => {
  if (titleTimer) clearTimeout(titleTimer);
  titleTimer = setTimeout(saveTitle, 300);
};

watch([settingsIcon, settingsIconRemoved], async () => {
  const threadId = activeId.value;
  if (!props.modelValue || !threadId || !isGroupThread(activeThread.value) || (!settingsIcon.value && !settingsIconRemoved.value)) return;

  const prevIcon = activeThread.value?.icon_path || null;
  const nextIcon = settingsIcon.value && me.value?.org_id ? await uploadChatThreadIcon(me.value.org_id, settingsIcon.value, threadId) : null;
  patchThread(threadId, { icon_path: nextIcon });

  try {
    await $fetch<void>(`/api/chat/threads/${threadId}`, { method: "PATCH", body: { iconPath: nextIcon } });
    if (prevIcon && prevIcon !== nextIcon) await removeFromBucket(iconBucket, [prevIcon]).catch(() => {});
    settingsIcon.value = null;
    settingsIconRemoved.value = false;
  } catch (error) {
    patchThread(threadId, { icon_path: prevIcon });
    fail(error);
  }
});

const updateParticipants = async (next: string[], request: () => Promise<void>) => {
  const threadId = activeId.value;
  if (!threadId) return;

  const prev = [...ids.value];
  patchParticipants(threadId, next);

  try {
    await request();
  } catch (error) {
    patchParticipants(threadId, prev);
    fail(error);
  }
};

const addUser = (userId: string) => {
  if (idSet.value.has(userId)) return;
  void updateParticipants([...ids.value, userId], () => $fetch<void>(`/api/chat/threads/${activeId.value}/participants`, { method: "POST", body: { userId } }));
};

const removeUser = (userId: string) => {
  if (!canManage.value || userId === meId.value) return;
  void updateParticipants(
    ids.value.filter((id) => id !== userId),
    () => $fetch<void>(`/api/chat/threads/${activeId.value}/participants/${userId}`, { method: "DELETE" }),
  );
};

const leaveGroup = () => {
  const threadId = activeId.value;
  if (!threadId || !confirm("Gruptan ayrılmak istiyor musun?")) return;
  removeThreadState(threadId);
  emit("update:modelValue", false);
  void updateParticipants(
    ids.value.filter((id) => id !== meId.value),
    () => $fetch<void>(`/api/chat/threads/${threadId}/participants/${meId.value}`, { method: "DELETE" }),
  );
};

onBeforeUnmount(() => {
  if (titleTimer) clearTimeout(titleTimer);
  if (settingsIconPreviewUrl.value) URL.revokeObjectURL(settingsIconPreviewUrl.value);
});
</script>

<template>
  <UModal
    :open="modelValue"
    :title="title(activeThread)"
    description="Grup bilgilerini ve üyeleri yönetin"
    @update:open="emit('update:modelValue', $event)"
    :ui="{
      content: 'max-w-xs',
    }">
    <template #content>
      <section v-if="activeThread" class="space-y-4 p-5">
        <header class="flex items-center justify-between">
          <p class="font-semibold">{{ title(activeThread) }}</p>
          <UButton icon="i-lucide-x" color="neutral" class="cursor-pointer" variant="ghost" aria-label="Grup ayarları modalını kapat" @click="emit('update:modelValue', false)" />
        </header>
        <div class="flex flex-col items-center">
          <UiImageUploadField
            :preview-url="settingsIconDisplaySrc"
            preview-alt="Grup ikonu"
            select-label="İkon seç"
            remove-label="İkonu kaldır"
            @select="onSettingsIconChange"
            @remove="markSettingsIconForRemoval">
            <template #preview>
              <UiAvatar :src="settingsIconDisplaySrc" :name="title(activeThread)" size="xl" class="size-20 shadow-xl" />
            </template>
          </UiImageUploadField>
        </div>

        <input
          v-model="settingsTitle"
          class="h-11 w-full rounded-full border border-black/10 bg-white px-3 transition outline-none focus:border-black/20 focus:shadow"
          placeholder="Grup adı"
          @input="queueSaveTitle"
          @blur="saveTitle"
          @keydown.enter.prevent="saveTitle" />

        <div class="flex flex-col gap-2 rounded-2xl bg-black/5 p-2">
          <label
            v-for="user in availableUsers.slice(0, 6)"
            :key="`add-${user.auth_user_id}`"
            class="flex cursor-pointer items-center justify-between gap-3 rounded-xl p-3 transition select-none hover:bg-white/70"
            @click="addUser(user.auth_user_id)">
            <div class="flex min-w-0 items-center gap-3">
              <UiAvatar :path="user.avatar_path" :name="name(user)" size="sm" />
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-medium">{{ name(user) }}</div>
                <div v-if="user.description" class="truncate text-xs text-black/40">{{ user.description }}</div>
              </div>
            </div>
            <div class="flex size-5 shrink-0 items-center justify-center rounded-full border border-black/12 bg-white text-transparent transition hover:bg-black/5">
              <UIcon name="i-lucide-check" class="size-3" />
            </div>
          </label>

          <div
            v-for="user in members"
            :key="user.auth_user_id"
            @click="user.auth_user_id === meId ? leaveGroup() : removeUser(user.auth_user_id)"
            class="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-black/8 transition select-none">
            <div class="flex min-w-0 items-center gap-3">
              <UiAvatar :path="user.avatar_path" :name="name(user)" size="sm" />
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-medium">{{ name(user) }}</div>
                <div class="truncate text-xs text-black/40">{{ user.auth_user_id === meId ? "Sen" : user.description || "Üye" }}</div>
              </div>
            </div>
            <div
              v-if="canManage && user.auth_user_id !== meId"
              class="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-red-500 text-white transition hover:bg-red-700">
              <UIcon name="i-lucide-minus" class="size-3" />
            </div>
            <div v-else-if="user.auth_user_id === meId && isGroupThread(activeThread)" class="cursor-pointer text-right text-xs text-black/45 transition hover:text-black">
              Gruptan ayrıl
            </div>
          </div>
        </div>
      </section>
    </template>
  </UModal>
</template>
