<script setup lang="ts">
const input = defineModel<string>({ required: true });
const files = defineModel<File[]>("files", { default: () => [] });

defineProps<{ typingText: string }>();

const emit = defineEmits<{
  settings: [];
  remove: [];
  "remove-message": [id: string];
  submit: [];
}>();

const { activeThread, isPending } = useMessages();

const listEl = ref<{ scrollToBottom: () => void } | null>(null);
const composerEl = ref<{ focus: () => void } | null>(null);

const scrollToBottom = () => listEl.value?.scrollToBottom();
const focusInput = () => composerEl.value?.focus();

defineExpose({ scrollToBottom, focusInput });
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
    <div v-else class="relative flex h-full flex-col bg-desert-storm-75 bg-[url(/chat-bg.svg)] bg-size-[300px]">
      <MessagesChatHeader @settings="emit('settings')" @remove="emit('remove')" />

      <MessagesChatList ref="listEl" @remove="emit('remove-message', $event)" />

      <Transition name="fade">
        <span v-if="typingText" class="absolute bottom-20 left-6 z-1 rounded-full bg-white px-3 py-1 font-medium shadow-md">
          {{ typingText }}
        </span>
      </Transition>

      <MessagesChatComposer ref="composerEl" v-model="input" v-model:files="files" :disabled="!activeThread" :pending="isPending()" @submit="emit('submit')" />
    </div>

  </main>
</template>
