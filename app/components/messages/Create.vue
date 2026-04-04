<script setup lang="ts">
import { computed, ref, watch } from "vue";

import { useMessages } from "../../composables/useMessages";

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

const canStart = computed(() => selectedIds.value.length === 1 || (selectedIds.value.length > 1 && !!groupTitle.value.trim()));

watch(
  () => props.modelValue,
  (value) => {
    if (value) return;
    selectedIds.value = [];
    groupTitle.value = "";
    groupIcon.value = null;
    groupIconRemoved.value = false;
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
          <button
            type="button"
            class="inline-flex size-9 items-center justify-center hover:bg-black/5"
            aria-label="Yeni mesaj modalını kapat"
            @click="emit('update:modelValue', false)">
            <UIcon name="i-akar-icons-cross" class="size-4" />
          </button>
        </header>

        <div class="space-y-2 border border-black/10 p-2">
          <label v-for="user in users" :key="user.auth_user_id" class="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-black/5">
            <input v-model="selectedIds" type="checkbox" :value="user.auth_user_id" class="size-4 rounded border-black/20" />
            <span class="text-sm">{{ name(user) }}</span>
          </label>
        </div>

        <input v-if="selectedIds.length > 1" v-model="groupTitle" class="h-10 w-full border border-black/10 px-3 text-sm" placeholder="Grup adı" />

        <div v-if="selectedIds.length > 1" class="border border-black/10 p-3">
          <div class="mb-2 text-xs text-black/45">Grup ikonu</div>
          <AppProfileAvatarSection
            v-model:selected-file="groupIcon"
            v-model:remove-avatar="groupIconRemoved"
            :src="defaultGroupIconSrc"
            name="Grup"
            bucket="chat-thread-icons"
            preview-alt="Grup ikonu"
            select-label="Ikon sec"
            remove-label="Ikonu kaldir" />
        </div>

        <div class="flex justify-end">
          <button type="button" class="border border-black bg-black px-4 py-2 text-sm text-white disabled:opacity-50" :disabled="!canStart" @click="start">Ac</button>
        </div>
      </section>
    </template>
  </UModal>
</template>
