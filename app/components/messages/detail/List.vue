<script setup lang="ts">
const props = defineProps<{
  messages: ChatMessage[];
  meId: string;
  activeThread: ChatThread;
  isGroupThread: (thread?: ChatThread | null) => boolean;
  author: (id?: string) => WorkspaceUser | undefined;
  name: (user?: { first_name?: string | null; last_name?: string | null } | null) => string;
}>();

const emit = defineEmits<{
  (e: "remove", id: string): void;
}>();

const listEl = ref<HTMLElement | null>(null);

const scrollToBottom = async () => {
  await nextTick();
  if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight;
};

defineExpose({ scrollToBottom });
</script>

<template>
  <div ref="listEl" class="min-h-0 flex-1 space-y-2 overflow-auto p-3">
    <div v-for="message in props.messages" :key="message.id" class="flex" :class="message.author_id === props.meId ? 'justify-end' : 'justify-start'">
      <div class="max-w-[75%]">
        <div v-if="message.author_id !== props.meId && props.isGroupThread(props.activeThread)" class="mb-1 flex items-center gap-2 px-1">
          <UiAvatar
            :path="props.author(message.author_id)?.avatar_path"
            bucket="user-avatars"
            :name="props.name(props.author(message.author_id))"
            size="2xs"
            class="size-5 shrink-0" />
          <div class="truncate text-xs text-black/45">{{ props.name(props.author(message.author_id)) }}</div>
        </div>
        <div class="px-3 py-2 text-sm" :class="message.author_id === props.meId ? 'bg-black text-white' : 'border border-black/10 bg-white'">
          <div class="whitespace-pre-wrap">{{ message.body }}</div>
          <div class="mt-1 flex items-center justify-end gap-2 text-[11px] opacity-60">
            <button v-if="message.author_id === props.meId" class="transition hover:opacity-100" @click="emit('remove', message.id)">Sil</button>
            <NuxtTime :datetime="message.created_at" locale="tr-TR" hour="2-digit" minute="2-digit" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
