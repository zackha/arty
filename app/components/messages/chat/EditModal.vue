<script setup lang="ts">
const props = defineProps<{ message: ChatMessage | null }>();
const emit = defineEmits<{
  save: [messageId: string, body: string];
  close: [];
}>();

const draft = ref("");
const open = computed(() => !!props.message);
const saving = ref(false);

watch(
  () => props.message,
  (msg) => {
    if (msg) {
      draft.value = msg.body;
      saving.value = false;
    }
  },
);

const handleSave = async () => {
  const trimmed = draft.value.trim();
  if (!trimmed || !props.message) return;
  if (trimmed === props.message.body.trim()) {
    emit("close");
    return;
  }
  saving.value = true;
  emit("save", props.message.id, trimmed);
};

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === "Escape") emit("close");
};
</script>

<template>
  <UModal :open="open" @update:open="(val) => !val && emit('close')" @keydown.native="handleKeydown">
    <template #content>
      <section class="flex flex-col gap-4 p-5">
        <header class="flex items-center justify-between">
          <p class="font-semibold">Mesajı Düzenle</p>
          <button type="button" class="flex size-6 cursor-pointer items-center justify-center rounded-full bg-black/5 text-black/40 transition hover:bg-black/10 hover:text-black" @click="emit('close')">
            <UIcon name="i-lucide-x" class="size-3.5" />
          </button>
        </header>

        <div class="rounded-2xl border border-black/10 bg-black/5 px-4 py-3 transition focus-within:border-black/15 focus-within:bg-white">
          <LazyUiEditor
            v-model="draft"
            placeholder="Mesajı düzenle…"
            :ui="{ base: 'min-h-20 max-h-56 overflow-y-auto p-0 font-medium sm:px-0 sm:py-0' }" />
        </div>

        <div class="flex justify-end gap-2">
          <button class="button bg-black/40 px-3.5" @click="emit('close')">İptal</button>
          <button class="button bg-black px-3.5" :disabled="!draft.trim() || saving" @click="handleSave">Kaydet</button>
        </div>
      </section>
    </template>
  </UModal>
</template>
