<script setup lang="ts">
const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
  (e: "open", id: string): void;
}>();

const { pendingId, pending, threads, activeId, users, name, defaultGroupIconSrc, clearPending } = useMessages();

const selectedIds = ref<string[]>([]);
const groupTitle = ref("");
const groupIcon = ref<File | null>(null);
const groupIconRemoved = ref(false);
const groupIconPreviewUrl = ref("");
const groupTitleInput = ref<HTMLInputElement | null>(null);

const groupIconDisplaySrc = computed(() => groupIconPreviewUrl.value || defaultGroupIconSrc);

const onGroupIconChange = (file: File) => {
  if (groupIconPreviewUrl.value) URL.revokeObjectURL(groupIconPreviewUrl.value);
  groupIcon.value = file;
  groupIconRemoved.value = false;
  groupIconPreviewUrl.value = URL.createObjectURL(file);
};

const markGroupIconForRemoval = () => {
  if (groupIconPreviewUrl.value) URL.revokeObjectURL(groupIconPreviewUrl.value);
  groupIconPreviewUrl.value = "";
  groupIcon.value = null;
  groupIconRemoved.value = true;
};

onBeforeUnmount(() => {
  if (groupIconPreviewUrl.value) URL.revokeObjectURL(groupIconPreviewUrl.value);
});

const canStart = computed(() => selectedIds.value.length === 1 || (selectedIds.value.length > 1 && !!groupTitle.value.trim()));

watch(
  () => props.modelValue,
  (value) => {
    if (value) return;
    selectedIds.value = [];
    groupTitle.value = "";
    groupIcon.value = null;
    groupIconRemoved.value = false;
    if (groupIconPreviewUrl.value) URL.revokeObjectURL(groupIconPreviewUrl.value);
    groupIconPreviewUrl.value = "";
  },
);

const start = async () => {
  if (!canStart.value) return;
  const ids = [...selectedIds.value];
  const isGroup = ids.length > 1;
  const existing =
    !isGroup && ids[0]
      ? threads.value.find((thread: ChatThread) => !thread.title?.trim() && (thread.participant_user_ids?.length ?? 0) === 1 && thread.participant_user_ids?.[0] === ids[0])?.id ||
        ""
      : "";

  emit("update:modelValue", false);
  if (existing) return void emit("open", existing);

  const picked = users.value.filter((item: WorkspaceUser) => ids.includes(item.auth_user_id));
  const title = isGroup ? groupTitle.value.trim() : "";
  clearPending();
  pending.value = {
    title: title || null,
    display_title: title || picked.map(name).join(", ") || "Sohbet",
    participant_user_ids: ids,
    iconFile: groupIcon.value,
    icon_src: isGroup ? (groupIcon.value ? URL.createObjectURL(groupIcon.value) : defaultGroupIconSrc) : null,
    messages: [],
    created_at: new Date().toISOString(),
  };
  activeId.value = pendingId;
  emit("open", pendingId);
};
</script>

<template>
  <UModal
    :open="modelValue"
    title="Yeni mesaj"
    description="Yeni bir sohbet başlatın veya grup oluşturun"
    @update:open="emit('update:modelValue', $event)"
    :ui="{
      content: 'max-w-xs',
    }">
    <template #content>
      <section class="space-y-4 p-5">
        <header class="flex items-center justify-between">
          <p class="font-semibold">Yeni mesaj</p>
          <UButton icon="i-lucide-x" color="neutral" class="cursor-pointer" variant="ghost" aria-label="Yeni mesaj modalını kapat" @click="emit('update:modelValue', false)" />
        </header>

        <div v-if="selectedIds.length > 1" class="space-y-6">
          <UiImageUploadField
            :preview-url="groupIconDisplaySrc"
            preview-alt="Grup ikonu"
            select-label="İkon seç"
            remove-label="İkonu kaldır"
            @select="onGroupIconChange"
            @remove="markGroupIconForRemoval">
            <template #preview>
              <UiAvatar :src="groupIconDisplaySrc" name="Grup" size="3xl" class="size-20 shadow-xl" />
            </template>
          </UiImageUploadField>

          <input
            ref="groupTitleInput"
            v-model="groupTitle"
            class="h-11 w-full rounded-full border border-black/10 bg-white px-3 transition outline-none focus:border-black/20 focus:shadow"
            placeholder="Grup adı" />
        </div>

        <div class="flex flex-col gap-2 rounded-2xl bg-black/5 p-2">
          <label
            v-for="user in users"
            :key="user.auth_user_id"
            class="flex cursor-pointer items-center justify-between gap-3 rounded-xl p-3 transition select-none"
            :class="selectedIds.includes(user.auth_user_id) ? 'bg-white shadow-sm ring-1 ring-black/8' : 'hover:bg-white/70'">
            <input v-model="selectedIds" type="checkbox" :value="user.auth_user_id" class="sr-only" @change="selectedIds.length > 1 && nextTick(() => groupTitleInput?.focus())" />
            <div class="flex min-w-0 items-center gap-3">
              <UiAvatar :path="user.avatar_path" :name="name(user)" size="sm" class="shrink-0" />
              <div class="flex min-w-0 flex-1 flex-col">
                <div class="truncate font-medium">
                  {{ name(user) }}
                </div>
                <div v-if="user.description" class="truncate text-xs text-black/45">
                  {{ user.description }}
                </div>
              </div>
            </div>
            <div
              class="flex size-5 shrink-0 items-center justify-center rounded-full border transition"
              :class="selectedIds.includes(user.auth_user_id) ? 'border-black/15 bg-emerald-500 text-white' : 'border-black/12 bg-white text-transparent'">
              <UIcon name="i-lucide-check" class="size-3" />
            </div>
          </label>
        </div>

        <button
          type="button"
          class="w-full cursor-pointer justify-center rounded-full bg-black px-4 py-3 font-semibold text-white transition disabled:opacity-50"
          :disabled="!canStart"
          @click="start">
          Sohbeti Başlat
        </button>
      </section>
    </template>
  </UModal>
</template>
