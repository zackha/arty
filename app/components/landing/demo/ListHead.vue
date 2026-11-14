<script setup lang="ts">
// `brand`: the tickets list's title, set in Helvetica Neue and blue as in tickets/sidebar/Header.vue
defineProps<{ title: string; brand?: boolean }>();
</script>

<template>
  <div class="flex items-center justify-between px-5 pt-4 pb-3.5">
    <b
      class="text-xl leading-[1.625rem] font-bold"
      :class="brand ? 'font-[\'Helvetica_Neue\',Helvetica,Arial,sans-serif] tracking-[-0.02em] text-blue-500' : 'tracking-[-0.01em]'"
      >{{ title }}</b
    >
    <span class="grid size-10 place-items-center rounded-full bg-blue-500 text-white"><UiSystemIcon name="plus" weight="medium" class="size-4" /></span>
  </div>
</template>
