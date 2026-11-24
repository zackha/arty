<script setup lang="ts">
const props = defineProps<{ modelValue: boolean; assignedTo?: string }>();
const emit = defineEmits<{
  (e: "update:modelValue", v: boolean): void;
}>();
const { newDraft, submitDraft } = useTickets();
const { quickTicketShortcut } = useDesktopPlatform();

watch(
  () => props.modelValue,
  (open) => {
    if (open) newDraft.value.assignedTo = props.assignedTo ?? "";
  },
);

// Sent once the modal has faded out: submitDraft() empties the draft at once, which would wipe the form mid-fade
let sending = false;
const create = () => {
  sending = true;
  emit("update:modelValue", false);
};

const send = async () => {
  if (!sending) return;
  sending = false;

  const notification = push.promise("Talep oluşturuluyor...");

  try {
    const created = await submitDraft();
    notification.resolve({ message: created.title, duration: 8000, props: { number: created.number } });
    if (created.filesFailed) push.error("Dosyalar yüklenemedi.");
  } catch {
    notification.reject("Talep oluşturulamadı.");
  }
};

// ProseMirror marks every Esc as handled, so the modal wouldn't close from the text. An Esc that still reaches the
// modal closes it; the mention menu stops its own Esc, and an open menu or popover takes it as the top layer.
const onEscapeKeyDown = (e: KeyboardEvent) => e.defaultPrevented && emit("update:modelValue", false);
</script>

<template>
  <UModal
    :open="modelValue"
    title="Yeni Talep Oluştur"
    description="Yeni bir destek talebi oluşturun"
    :content="{ onEscapeKeyDown }"
    :ui="{ content: 'max-w-140 overflow-visible' }"
    @update:open="emit('update:modelValue', $event)"
    @after:leave="send">
    <template #content>
      <TicketsCreateForm @submit="create" />
      <p v-if="quickTicketShortcut" class="absolute inset-x-0 top-full mt-3 text-center text-xs text-black/50">
        Bir dahakine her uygulamadan: <span class="font-medium text-black/70">{{ quickTicketShortcut }}</span>
      </p>
    </template>
  </UModal>
</template>
