<script setup lang="ts">
const input = defineModel<string>({ required: true });
const files = defineModel<File[]>("files", { default: () => [] });
const replyToId = defineModel<string>("replyToId", { default: "" });

defineProps<{
  disabled?: boolean;
}>();

const emit = defineEmits<{ submit: [] }>();

// ── File picker ────────────────────────────────────────────────────────
const { useAttachmentDropzone } = useFileStorage();
const { onFiles } = useAttachmentDropzone(files);

// ── Reply ──────────────────────────────────────────────────────────────
// The message being answered, shown over the editor until it is sent or let go; one deleted meanwhile is gone from here too.
const { activeMessages } = useMessages();
const replyTo = computed(() => activeMessages.value.find((message) => message.id === replyToId.value && !message.deleted_at));

const editor = useTemplateRef<{ focus: () => void }>("editor");

// The editor loads lazily: a focus asked for before it has loaded waits for it
const focus = () => {
  if (editor.value) editor.value.focus();
  else watch(editor, (loaded) => loaded?.focus(), { once: true });
};

watch(replyToId, (id) => id && focus());

defineExpose({ focus });

// ── Submit on Enter (not Shift+Enter, not IME); Escape lets go of the reply ──
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape" && replyTo.value) return void (replyToId.value = "");
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
  if (!(event.target as HTMLElement | null)?.closest('[contenteditable="true"]')) return;
  event.preventDefault();
  emit("submit");
};

// ── Expanded mode (multiline, attachments or a reply) ──────────────────
const expanded = computed(() => files.value.length > 0 || input.value.includes("\n") || Boolean(replyTo.value));
</script>

<template>
  <form
    class="m-3 mt-0 flex flex-col gap-2 bg-white shadow-[0_1px_6px_rgb(0_0_0/0.12)]"
    :class="expanded ? 'rounded-3xl' : 'rounded-full'"
    @submit.prevent="emit('submit')"
    @keydown.capture="onKeydown">
    <div v-if="replyTo" class="flex items-center gap-1 px-2 pt-2">
      <MessagesChatQuote :message="replyTo" class="min-w-0 flex-1" />
      <button
        type="button"
        aria-label="Yanıtlamaktan vazgeç"
        class="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-desert-storm-50"
        @click="replyToId = ''">
        <UiSystemIcon name="xmark" weight="medium" class="size-3.5 text-black/80" />
      </button>
    </div>

    <UiAttachmentDraft v-model="files" />

    <div class="flex items-end gap-2 p-1.5">
      <!-- File attach -->
      <label class="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-desert-storm-50">
        <UiSystemIcon name="plus" weight="medium" class="size-5 text-black/80" />
        <input type="file" multiple class="hidden" :disabled="disabled" @change="onFiles" />
      </label>

      <!-- Editor -->
      <div class="min-w-0 flex-1">
        <LazyUiEditor
          ref="editor"
          v-model="input"
          placeholder="Mesaj yaz…"
          :ui="{
            // WhatsApp's 15px text and black/60 placeholder (important: Nuxt UI's text-dimmed placeholder rule wins otherwise)
            base: 'min-h-10 top-px max-h-56 overflow-y-auto p-0 sm:px-0 sm:py-2 text-[0.9375rem]/5.5 [&_p.is-editor-empty:first-child]:before:text-black/60!',
          }" />
      </div>

      <!-- Send -->
      <Transition name="fade">
        <button
          v-if="input.trim() || files.length"
          type="submit"
          class="inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-black transition hover:scale-105 disabled:opacity-20"
          :disabled="disabled">
          <UiSystemIcon name="paperplane.fill" weight="medium" class="-ml-1 size-6 rotate-45 text-white" />
        </button>
      </Transition>
    </div>
  </form>
</template>
