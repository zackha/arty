<script setup lang="ts">
const props = defineProps<{
  canSubmit: boolean;
  mode: AppProfileMode;
  saving: boolean;
}>();

defineEmits<{
  (e: "close"): void;
  (e: "submit"): void;
}>();

const submitLabel = computed(() => {
  if (props.saving) return "Kaydediliyor…";
  return props.mode === "create" ? "Kullanıcı ekle" : "Kaydet";
});
</script>

<template>
  <div class="flex justify-end gap-3">
    <UButton variant="ghost" color="neutral" :disabled="saving" class="cursor-pointer transition" @click="$emit('close')"> İptal </UButton>
    <UButton :loading="saving" :disabled="saving || !canSubmit" class="cursor-pointer font-bold transition" @click="$emit('submit')">
      {{ submitLabel }}
    </UButton>
  </div>
</template>
