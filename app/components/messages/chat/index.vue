<script setup lang="ts">
const input = defineModel<string>({ required: true });
const files = defineModel<File[]>("files", { default: () => [] });

defineProps<{
  thread: ChatThread | null;
  pending: boolean;
  threadTitle: string;
  typingText: string;
  avatarSrc: string | null;
  avatarPath: string | null;
  avatarBucket: string;
  messages: ChatMessage[];
  meId: string;
  isGroupThread: (thread?: ChatThread | null) => boolean;
  author: (id?: string) => WorkspaceUser | undefined;
  name: (user?: { first_name?: string | null; last_name?: string | null } | null) => string;
}>();

const emit = defineEmits<{
  (e: "settings"): void;
  (e: "remove"): void;
  (e: "remove-message", id: string): void;
  (e: "submit"): void;
}>();

const listEl = ref<{ scrollToBottom: () => Promise<void> } | null>(null);
const composerEl = ref<{ focus: () => Promise<void> } | null>(null);

const scrollToBottom = async () => await listEl.value?.scrollToBottom();
const focus = async () => await composerEl.value?.focus();

defineExpose({ scrollToBottom, focus });
</script>

<template>
  <main class="flex min-w-0 flex-1 flex-col bg-white">
    <div v-if="!thread" class="bg-desert-storm-50 flex h-full flex-col items-center justify-between px-6 py-10 text-center">
      <div></div>

      <div class="flex flex-col items-center">
        <UiSystemIcon name="bubble.left.and.text.bubble.right.fill" weight="medium" class="size-40 text-black/20" />
        <p class="mt-4 text-4xl font-light">Mesajlaşmaya Başla</p>
        <p class="mt-4 text-black/70">Ekibinizle doğrudan yazışın, grup sohbetleri oluşturun ve konuşmaları tek yerde takip edin.</p>
      </div>

      <div class="flex items-center gap-2 text-black/50">
        <UiSystemIcon name="lock" weight="medium" class="size-5" />
        <p>Mesajlarınız, ekip içinde güvenli şekilde görüntülenir.</p>
      </div>
    </div>

    <div v-else class="bg-desert-storm-75 relative flex h-full flex-col bg-[url(/chat-bg.svg)] bg-size-[300px]">
      <MessagesChatHeader
        :pending="pending"
        :group-thread="isGroupThread(thread)"
        :thread-title="threadTitle"
        :typing-text="typingText"
        :avatar-src="avatarSrc"
        :avatar-path="avatarPath"
        :avatar-bucket="avatarBucket"
        @settings="emit('settings')"
        @remove="emit('remove')" />

      <MessagesChatList
        ref="listEl"
        :messages="messages"
        :me-id="meId"
        :active-thread="thread"
        :is-group-thread="isGroupThread"
        :author="author"
        :name="name"
        @remove="emit('remove-message', $event)" />

      <Transition name="fade">
        <span v-if="typingText" class="absolute bottom-20 left-6 z-1 rounded-full bg-white px-3 py-1 font-medium shadow-md">{{ typingText }}</span>
      </Transition>

      <MessagesChatComposer ref="composerEl" v-model="input" v-model:files="files" :disabled="!thread" :pending="pending" @submit="emit('submit')" />
    </div>
  </main>
</template>
