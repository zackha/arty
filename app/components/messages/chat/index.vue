<script setup lang="ts">
const input = defineModel<string>({ required: true });
const files = defineModel<File[]>("files", { default: () => [] });
const replyToId = defineModel<string>("replyToId", { default: "" });

defineProps<{ typingText: string }>();

const emit = defineEmits<{
  settings: [];
  remove: [];
  "remove-message": [id: string];
  submit: [];
}>();

const { activeThread } = useMessages();

const isDragging = ref(false);
provide("dropzoneActive", isDragging);

const composer = useTemplateRef("composer");

defineExpose({ focusComposer: () => composer.value?.focus() });
</script>

<template>
  <main class="flex min-w-0 flex-1 flex-col bg-white">
    <!-- Empty state -->
    <div v-if="!activeThread" class="flex h-full flex-col items-center justify-between bg-desert-storm-50 px-6 py-10 text-center">
      <div />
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

    <!-- Chat -->
    <div id="message-chat-main" v-else class="relative flex h-full flex-col bg-desert-storm-75 bg-[url(/chat-bg.svg)] bg-size-[300px]">
      <MessagesChatHeader :typing-text="typingText" @settings="emit('settings')" @remove="emit('remove')" />

      <MessagesChatList :key="activeThread.id" @reply="replyToId = $event" @remove="emit('remove-message', $event)" />

      <MessagesChatComposer ref="composer" v-model="input" v-model:files="files" v-model:reply-to-id="replyToId" :disabled="!activeThread" @submit="emit('submit')" />

      <UiAttachmentDropzone v-model="files" to="#message-chat-main" />

      <Transition name="fade">
        <UiDropzoneOverlay v-if="isDragging" />
      </Transition>
    </div>
  </main>
</template>
