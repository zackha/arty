<script setup lang="ts">
const input = defineModel<string>({ required: true });
const files = defineModel<File[]>("files", { default: () => [] });

defineProps<{
  disabled?: boolean;
}>();

const emit = defineEmits<{ submit: [] }>();

// ── File picker ────────────────────────────────────────────────────────
const { ticketAttachmentMaxSize } = useFileStorage();

const onFiles = (event: Event) => {
  const el = event.target as HTMLInputElement;
  const dropped = Array.from(el.files ?? []);
  el.value = "";

  const oversized = dropped.filter((f) => f.size > ticketAttachmentMaxSize);
  if (oversized.length) {
    push.error(`Dosya boyutu 1MB'ı geçemez: ${oversized.map((f) => f.name).join(", ")}`);
  }

  const seen = new Set(files.value.map((f) => `${f.name}-${f.size}-${f.lastModified}`));
  const next = [...files.value];
  for (const file of dropped) {
    if (file.size > ticketAttachmentMaxSize) continue;
    const key = `${file.name}-${file.size}-${file.lastModified}`;
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(file);
  }
  files.value = next;
};

// ── Submit on Enter (not Shift+Enter, not IME) ─────────────────────────
const onKeydown = (event: KeyboardEvent) => {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
  if (!(event.target as HTMLElement | null)?.closest('[contenteditable="true"]')) return;
  event.preventDefault();
  emit("submit");
};

// ── Expanded mode (multiline or attachments) ───────────────────────────
const expanded = computed(() => files.value.length > 0 || input.value.includes("\n"));
</script>

<template>
  <form
    class="m-3 mt-0 flex flex-col gap-2 bg-white p-1.5 shadow-md"
    :class="expanded ? 'rounded-3xl' : 'rounded-full'"
    @submit.prevent="emit('submit')"
    @keydown.capture="onKeydown">
    <div v-if="files.length" class="px-1 pt-1">
      <UiAttachmentList :items="files" @remove="files = files.filter((_, i) => i !== $event.index)" />
    </div>

    <div class="flex items-end gap-2">
      <!-- File attach -->
      <label class="hover:bg-desert-storm-50 inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition">
        <UiSystemIcon name="plus" weight="medium" class="size-5 text-black/80" />
        <input type="file" multiple class="hidden" :disabled="disabled" @change="onFiles" />
      </label>

      <!-- Editor -->
      <div class="min-w-0 flex-1">
        <LazyUiEditor
          v-model="input"
          placeholder="Mesaj yaz…"
          :ui="{
            base: 'min-h-10 top-px max-h-56 overflow-y-auto p-0 font-medium sm:px-0 sm:py-2',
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
