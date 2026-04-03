<script setup lang="ts">
const input = defineModel<string>({ required: true });

defineProps<{
  thread: ChatThread | null;
  pending: boolean;
  threadTitle: string;
  typingText: string;
  pendingIconSrc: string | null;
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
    <div v-if="!thread" class="m-auto text-sm text-black/40">Bir sohbet seç.</div>

    <template v-else>
      <MessagesDetailHeader
        :pending="pending"
        :group-thread="isGroupThread(thread)"
        :thread-title="threadTitle"
        :typing-text="typingText"
        :pending-icon-src="pendingIconSrc"
        :avatar-path="avatarPath"
        :avatar-bucket="avatarBucket"
        @settings="emit('settings')"
        @remove="emit('remove')" />

      <MessagesDetailList
        ref="listEl"
        :messages="messages"
        :me-id="meId"
        :active-thread="thread"
        :is-group-thread="isGroupThread"
        :author="author"
        :name="name"
        @remove="emit('remove-message', $event)" />

      <MessagesDetailComposer ref="composerEl" v-model="input" @submit="emit('submit')" />
    </template>
  </main>
</template>
