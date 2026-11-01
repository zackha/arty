<script setup lang="ts">
defineProps<{ title: string }>();
</script>

<template>
  <div class="flex items-center justify-between px-5 pt-4 pb-3.5">
    <b class="text-xl leading-[1.625rem] font-bold tracking-[-0.01em]">{{ title }}</b>
    <span class="grid size-10 place-items-center rounded-full bg-blue-500 text-white"><UiSystemIcon name="plus" weight="medium" class="size-4" /></span>
  </div>
</template>
