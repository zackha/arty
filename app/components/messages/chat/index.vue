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

const { activeThread } = useMessages();

const listEl = ref<{ scrollToBottom: () => void } | null>(null);

const scrollToBottom = () => listEl.value?.scrollToBottom();

defineExpose({ scrollToBottom });

const { useAttachmentDropzone } = useFileStorage();
const { dragCounter, onDragEnter, onDragLeave, onDragOver, onDrop } = useAttachmentDropzone(files);
</script>

<template>
  <main class="flex min-w-0 flex-1 flex-col bg-white">
    <!-- Empty state -->
    <div v-if="!activeThread" class="bg-desert-storm-50 flex h-full flex-col items-center justify-between px-6 py-10 text-center">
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
    <div
      v-else
      class="bg-desert-storm-75 relative flex h-full flex-col bg-[url(/chat-bg.svg)] bg-size-[300px]"
      @dragenter="onDragEnter"
      @dragleave="onDragLeave"
      @dragover="onDragOver"
      @drop="onDrop">
      <MessagesChatHeader @settings="emit('settings')" @remove="emit('remove')" />

      <MessagesChatList ref="listEl" @remove="emit('remove-message', $event)" />

      <Transition name="fade">
        <span v-if="typingText" class="absolute bottom-20 left-6 z-1 rounded-full bg-white px-3 py-1 font-medium shadow-md">
          {{ typingText }}
        </span>
      </Transition>

      <MessagesChatComposer ref="composerEl" v-model="input" v-model:files="files" :disabled="!activeThread" @submit="emit('submit')" />

      <Transition name="fade">
        <div v-if="dragCounter > 0" class="pointer-events-none absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-white/60 backdrop-blur-xs">
          <div class="absolute inset-3 rounded-2xl border-2 border-dashed border-black/20" />
          <div class="flex size-16 items-center justify-center rounded-full bg-white shadow-md">
            <UIcon name="i-akar-icons-cloud-upload" class="size-8 text-black/50" />
          </div>
          <p class="text-sm font-semibold text-black/60">Dosyaları buraya bırak</p>
          <p class="text-xs text-black/35">Maksimum dosya boyutu 1MB</p>
        </div>
      </Transition>
    </div>
  </main>
</template>
