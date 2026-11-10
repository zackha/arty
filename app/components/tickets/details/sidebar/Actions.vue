<script setup lang="ts">
defineEmits<{
  feedback: [];
  delete: [];
}>();

// In a narrow detail these sit in the status row as round icon buttons; the label stays for screen readers.
const narrow = "@max-3xl:size-8 @max-3xl:justify-center @max-3xl:rounded-full @max-3xl:border @max-3xl:border-black/10 @max-3xl:bg-white @max-3xl:hover:bg-black/5";
</script>

<template>
  <button class="inline-flex cursor-pointer items-center gap-2 hover:underline" :class="narrow" @click="$emit('feedback')">
    <UiSystemIcon name="heart" weight="medium" class="size-4" />
    <span class="@max-3xl:sr-only">Geri Bildirim</span>
  </button>

  <!-- Hidden for now, to be revisited.
  <button class="inline-flex cursor-pointer items-center gap-2 text-red-600 hover:underline" :class="narrow" @click="$emit('delete')">
    <UiSystemIcon name="trash" weight="medium" class="size-4" />
    <span class="@max-3xl:sr-only">Talebi Sil</span>
  </button>
  -->
</template>
