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

const create = async () => {
  emit("update:modelValue", false);

  const notification = push.promise("Talep oluşturuluyor...");

  try {
    const created = await submitDraft();
    notification.resolve({ message: created.title, duration: 8000, props: { number: created.number } });
    if (created.filesFailed) push.error("Dosyalar yüklenemedi.");
  } catch {
    notification.reject("Talep oluşturulamadı.");
  }
};
</script>

<template>
  <UModal
    :open="modelValue"
    title="Yeni Talep Oluştur"
    description="Yeni bir destek talebi oluşturun"
    :ui="{ content: 'overflow-visible' }"
    @update:open="emit('update:modelValue', $event)">
    <template #content>
      <TicketsCreateForm @submit="create" />
      <p v-if="quickTicketShortcut" class="absolute inset-x-0 top-full mt-3 text-center text-xs text-black/50">
        Bir dahakine her uygulamadan: <span class="font-medium text-black/70">{{ quickTicketShortcut }}</span>
      </p>
    </template>
  </UModal>
</template>
