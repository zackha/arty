<script setup lang="ts">
const emit = defineEmits<{
  (e: "create"): void;
  (e: "open", id: string): void;
}>();

const props = defineProps<{
  threads: ChatThread[];
  activeId: string;
  groupIconSrc: (thread?: ChatThread | null) => string | null;
  title: (thread?: ChatThread | null) => string;
  isGroupThread: (thread?: ChatThread | null) => boolean;
  avatarPath: (thread?: ChatThread | null) => string | null;
  avatarBucket: (thread?: ChatThread | null) => string;
  typingText: (thread?: ChatThread | null, inList?: boolean) => string;
}>();

const threadKey = (thread: ChatThread) => thread.created_at || thread.id;
</script>

<template>
  <aside class="flex flex-col overflow-hidden border-r border-black/15 p-4 max-lg:w-xs lg:w-[34%] xl:w-[30%] 2xl:w-[26%]">
    <div class="mb-3 flex items-center justify-between gap-2">
      <div class="text-[22px]">Mesajlar</div>

      <button
        type="button"
        class="hover:bg-desert-storm-50 inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition"
        @click="emit('create')">
        <UiSystemIcon name="plus.circle" weight="medium" class="size-6 text-black" />
      </button>
    </div>

    <div v-if="!props.threads.length" class="flex flex-1 items-center justify-center font-medium text-black/40">Mesaj yok</div>

    <TransitionGroup v-else name="list" tag="div" class="space-y-1 overflow-y-auto">
      <button
        v-for="thread in props.threads"
        :key="threadKey(thread)"
        type="button"
        class="group hover:bg-desert-storm-50 relative w-full cursor-pointer rounded-2xl p-3 text-left transition"
        :class="thread.id === props.activeId ? 'bg-desert-storm-50' : 'bg-transparent'"
        @click="emit('open', thread.id)">
        <div class="flex items-center gap-3">
          <UiAvatar
            :src="props.groupIconSrc(thread)"
            :path="props.avatarPath(thread)"
            :bucket="props.avatarBucket(thread)"
            :name="props.title(thread)"
            size="3xl"
            class="shrink-0" />

          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-2">
              <div class="truncate text-base">{{ props.title(thread) }}</div>
              <NuxtTime
                v-if="thread.last_message_at"
                :datetime="thread.last_message_at"
                locale="tr-TR"
                relative
                class="shrink-0 text-xs"
                :class="(thread.unread_count || 0) > 0 ? 'font-semibold text-black' : 'text-black/70'" />
            </div>

            <div class="flex items-center justify-between gap-2">
              <div class="truncate text-black/60">
                {{ props.typingText(thread, true) || thread.last_message_body || "Mesaj yok" }}
              </div>
              <Transition name="scale">
                <div v-if="(thread.unread_count || 0) > 0" class="flex size-5 shrink-0 items-center justify-center rounded-full bg-green-600 text-xs font-bold text-white">
                  {{ thread.unread_count }}
                </div>
              </Transition>
            </div>
          </div>
        </div>
      </button>
    </TransitionGroup>
  </aside>
</template>
