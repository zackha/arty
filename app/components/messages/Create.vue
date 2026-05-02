<script setup lang="ts">
const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  open: [id: string];
}>();

const { PENDING_ID, DEFAULT_GROUP_ICON, pending, threads, activeId, otherUsers, userName, clearPending } = useMessages();

const selectedIds = ref<string[]>([]);
const title = ref("");
const search = ref("");
const iconFile = ref<File | null>(null);
const iconPreview = ref("");
const titleInput = ref<HTMLInputElement | null>(null);
const userList = ref<HTMLElement | null>(null);

const iconSrc = computed(() => iconPreview.value || DEFAULT_GROUP_ICON);
const isMulti = computed(() => selectedIds.value.length > 1);
const canStart = computed(() => selectedIds.value.length === 1 || (isMulti.value && !!title.value.trim()));
const selectedSet = computed(() => new Set(selectedIds.value));
const filteredUsers = computed(() => {
  const q = search.value.trim().toLowerCase();
  return q ? otherUsers.value.filter((u) => userName(u).toLowerCase().includes(q)) : otherUsers.value;
});

const setIcon = (file: File | null) => {
  if (iconPreview.value) URL.revokeObjectURL(iconPreview.value);
  iconFile.value = file;
  iconPreview.value = file ? URL.createObjectURL(file) : "";
};

const toggleUser = (id: string) => {
  const list = userList.value;
  if (!list) return;
  const { scrollTop } = list;
  const topBefore = list.getBoundingClientRect().top;
  selectedIds.value = selectedSet.value.has(id) ? selectedIds.value.filter((x) => x !== id) : [...selectedIds.value, id];
  nextTick(() => {
    list.scrollTop = scrollTop + list.getBoundingClientRect().top - topBefore;
  });
};

const reset = () => {
  selectedIds.value = [];
  title.value = "";
  search.value = "";
  setIcon(null);
};

const start = () => {
  if (!canStart.value) return;
  const ids = [...selectedIds.value];
  const existing =
    !isMulti.value && ids[0] ? (threads.value.find((t) => !t.title?.trim() && t.participant_user_ids?.length === 1 && t.participant_user_ids[0] === ids[0])?.id ?? "") : "";

  emit("update:modelValue", false);
  if (existing) return void emit("open", existing);

  const picked = otherUsers.value.filter((u) => ids.includes(u.auth_user_id));
  const groupTitle = isMulti.value ? title.value.trim() : "";
  clearPending();
  pending.value = {
    title: groupTitle || null,
    display_title: groupTitle || picked.map(userName).join(", ") || "Sohbet",
    participant_user_ids: ids,
    iconFile: iconFile.value,
    icon_src: isMulti.value ? (iconFile.value ? URL.createObjectURL(iconFile.value) : DEFAULT_GROUP_ICON) : null,
    messages: [],
    created_at: new Date().toISOString(),
  };
  activeId.value = PENDING_ID;
  emit("open", PENDING_ID);
};

watch(isMulti, (v) => {
  if (v) nextTick(() => titleInput.value?.focus({ preventScroll: true }));
});

watch(
  () => props.modelValue,
  (open) => {
    if (!open) reset();
  },
);

onBeforeUnmount(() => setIcon(null));
</script>

<template>
  <UModal
    :open="modelValue"
    title="Yeni mesaj"
    description="Yeni bir sohbet başlatın veya grup oluşturun"
    :ui="{ content: 'max-w-xs' }"
    @update:open="emit('update:modelValue', $event)">
    <template #content>
      <section class="flex max-h-[85vh] flex-col gap-4 p-5">
        <header class="flex shrink-0 items-center justify-between">
          <p class="font-semibold">Yeni mesaj</p>
          <UButton icon="i-lucide-x" color="neutral" variant="ghost" aria-label="Kapat" @click="emit('update:modelValue', false)" />
        </header>

        <div v-if="isMulti" class="flex shrink-0 flex-col items-center gap-4">
          <UiImageUploadField :preview-url="iconSrc" preview-alt="Grup ikonu" select-label="İkon seç" remove-label="İkonu kaldır" @select="setIcon" @remove="() => setIcon(null)">
            <template #preview>
              <UiAvatar :src="iconSrc" name="Grup" size="3xl" class="size-20 shadow-xl" />
            </template>
          </UiImageUploadField>

          <input
            ref="titleInput"
            v-model="title"
            class="h-11 w-full rounded-full border border-black/10 bg-white px-3 transition outline-none focus:border-black/20 focus:shadow"
            placeholder="Grup adı" />
        </div>

        <div class="flex min-h-0 flex-1 flex-col gap-2 rounded-2xl bg-black/5 p-2">
          <div class="relative shrink-0">
            <UIcon name="i-lucide-search" class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-black/35" />
            <input
              v-model="search"
              class="h-9 w-full rounded-xl border border-black/8 bg-white py-2 pr-3 pl-9 text-sm transition outline-none focus:border-black/20 focus:shadow"
              placeholder="Kullanıcı ara..." />
          </div>

          <div ref="userList" class="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
            <p v-if="filteredUsers.length === 0" class="py-4 text-center text-sm text-black/40">Kullanıcı bulunamadı</p>
            <button
              v-for="user in filteredUsers"
              :key="user.auth_user_id"
              type="button"
              class="flex cursor-pointer items-center justify-between gap-3 rounded-xl p-3 text-left transition select-none"
              :class="selectedSet.has(user.auth_user_id) ? 'bg-white ring-1 ring-black/15 ring-inset' : 'hover:bg-white/70'"
              @click="toggleUser(user.auth_user_id)">
              <div class="flex min-w-0 items-center gap-3">
                <UiAvatar :path="user.avatar_path" :name="userName(user)" size="sm" class="shrink-0" />
                <div class="min-w-0 flex-1">
                  <p class="truncate font-medium">{{ userName(user) }}</p>
                  <p v-if="user.description" class="truncate text-xs text-black/45">{{ user.description }}</p>
                </div>
              </div>
              <div
                class="flex size-5 shrink-0 items-center justify-center rounded-full border transition"
                :class="selectedSet.has(user.auth_user_id) ? 'border-black/15 bg-emerald-500 text-white' : 'border-black/12 bg-white text-transparent'">
                <UIcon name="i-lucide-check" class="size-3" />
              </div>
            </button>
          </div>
        </div>

        <button type="button" class="button w-full shrink-0 bg-blue-600 disabled:opacity-50" :disabled="!canStart" @click="start">Sohbeti Başlat</button>
      </section>
    </template>
  </UModal>
</template>
