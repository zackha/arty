<script setup lang="ts">
defineProps<{
  canDelete?: boolean;
}>();

defineEmits<{
  feedback: [];
  delete: [];
}>();
</script>

<template>
  <button class="inline-flex cursor-pointer items-center space-x-2 hover:underline" @click="$emit('feedback')">
    <UiSystemIcon name="heart" weight="medium" class="size-4" />
    <span>Geri Bildirim</span>
  </button>

  <!-- <button v-if="canDelete" class="inline-flex cursor-pointer items-center space-x-2 text-red-600 hover:underline" @click="$emit('delete')">
    <UiSystemIcon name="trash" weight="medium" class="size-4" />
    <span>Talebi Sil</span>
  </button> -->
</template>
