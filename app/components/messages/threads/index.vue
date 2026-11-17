<script setup lang="ts">
const props = defineProps<{
  typingText: (thread?: ChatThread | null, inList?: boolean) => string;
}>();

const emit = defineEmits<{ open: [id: string] }>();

const { sortedThreads, activeId, threadTitle, threadAvatar, threadIconSrc, threadAvatarBucket } = useMessages();

const creating = ref(false);

const hasUnread = (thread: ChatThread) => (thread.unread_count ?? 0) > 0;
</script>

<template>
  <!-- Width, head and rows measured on WhatsApp's chat list, as the tickets list is; a new chat slides in over it -->
  <aside class="relative flex w-[clamp(20rem,30vw,32rem)] shrink-0 flex-col overflow-hidden border-r border-black/15">
    <UiListHead title="Mesajlar" class="shrink-0 px-5 py-3" @add="creating = true" />

    <div v-if="!sortedThreads.length" class="flex flex-1 items-center justify-center font-medium text-black/40">Mesaj yok</div>

    <UiScrollFade v-else color="white" class="min-h-0 flex-1">
      <TransitionGroup name="list" tag="div" class="space-y-1 pt-2">
        <button
          v-for="thread in sortedThreads"
          :key="thread.id"
          type="button"
          class="mx-2.5 flex h-18 w-[calc(100%-1.25rem)] cursor-pointer items-center rounded-xl text-left hover:bg-desert-storm-50"
          :class="thread.id === activeId ? 'bg-desert-storm-50' : 'bg-transparent'"
          @click="emit('open', thread.id)">
          <UiAvatar
            :src="threadIconSrc(thread)"
            :path="threadAvatar(thread)"
            :bucket="threadAvatarBucket(thread)"
            :name="threadTitle(thread)"
            size="3xl"
            class="ms-3.25 me-3.75 -mt-px shrink-0" />

          <div class="min-w-0 flex-1 pe-3.75">
            <div class="flex items-baseline">
              <div class="min-w-0 flex-1 truncate text-base/6 text-neutral-950">{{ threadTitle(thread) }}</div>
              <NuxtTime
                v-if="thread.last_message_at"
                :datetime="thread.last_message_at"
                locale="tr-TR"
                relative
                class="ms-1.5 shrink-0 text-xs/4"
                :class="hasUnread(thread) ? 'font-semibold text-black' : 'font-[420] text-black/60'" />
            </div>

            <div class="mt-0.5 flex items-center gap-2">
              <div class="min-w-0 flex-1 truncate text-sm/5 text-black/60">
                {{ props.typingText(thread, true) || (thread.last_message_body ? stripMarkdown(thread.last_message_body) : "") || "Mesaj yok" }}
              </div>
              <Transition name="scale">
                <UiCountBadge v-if="hasUnread(thread)" :count="thread.unread_count" class="bg-green-600" />
              </Transition>
            </div>
          </div>
        </button>
      </TransitionGroup>
    </UiScrollFade>

    <MessagesCreate v-model="creating" @open="emit('open', $event)" />
  </aside>
</template>
