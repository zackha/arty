<script setup lang="ts">
defineProps<{
  threads: ChatThread[];
  activeId: string;
  pendingId: string;
  pendingIconSrc: string | null;
  title: (thread?: ChatThread | null) => string;
  isGroupThread: (thread?: ChatThread | null) => boolean;
  avatarPath: (thread?: ChatThread | null) => string | null;
  avatarBucket: (thread?: ChatThread | null) => string;
  typingText: (thread?: ChatThread | null, inList?: boolean) => string;
}>();

const emit = defineEmits<{
  (e: "create"): void;
  (e: "open", id: string): void;
}>();
</script>

<template>
  <aside class="flex w-72 shrink-0 flex-col gap-2 border-r border-black/10 p-3">
    <button class="border border-black bg-black px-3 py-2 text-sm text-white" @click="emit('create')">Yeni mesaj</button>

    <button
      v-for="thread in threads"
      :key="thread.id"
      class="px-3 py-2 text-left"
      :class="thread.id === activeId ? 'bg-black/5' : 'hover:bg-black/5'"
      @click="emit('open', thread.id)">
      <div class="flex items-center justify-between gap-2">
        <div class="flex min-w-0 items-center gap-2">
          <UiAvatar
            :src="thread.id === pendingId && isGroupThread(thread) ? pendingIconSrc : null"
            :path="avatarPath(thread)"
            :bucket="avatarBucket(thread)"
            :name="title(thread)"
            size="xs"
            class="size-7 shrink-0" />
          <div class="truncate font-medium">{{ title(thread) }}</div>
        </div>
        <div v-if="thread.unread_count" class="min-w-5 rounded-full bg-black px-1.5 text-center text-[11px] leading-5 text-white">{{ thread.unread_count }}</div>
      </div>
      <div class="truncate text-sm" :class="typingText(thread, true) || thread.unread_count ? 'font-medium text-black' : 'text-black/50'">
        {{ typingText(thread, true) || thread.last_message_body || "Mesaj yok" }}
      </div>
    </button>
  </aside>
</template>
