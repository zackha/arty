<script setup lang="ts">
defineProps<{
  canDelete?: boolean;
}>();

defineEmits<{
  files: [event: Event];
  feedback: [];
  delete: [];
}>();
</script>

<template>
  <label class="inline-flex cursor-pointer items-center space-x-2 hover:underline">
    <UiSystemIcon name="paperclip" weight="medium" class="size-4" />
    <span>Dosya ekle</span>
    <input type="file" multiple class="hidden" @change="$emit('files', $event)" />
  </label>

  <button class="inline-flex cursor-pointer items-center space-x-2 hover:underline" @click="$emit('feedback')">
    <UiSystemIcon name="heart" weight="medium" class="size-4" />
    <span>Geri Bildirim</span>
  </button>

  <button v-if="canDelete" class="inline-flex cursor-pointer items-center space-x-2 text-red-600 hover:underline" @click="$emit('delete')">
    <UiSystemIcon name="trash" weight="medium" class="size-4" />
    <span>Talebi Sil</span>
  </button>
</template>
