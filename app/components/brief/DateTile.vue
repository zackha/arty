<script setup lang="ts">
// A small calendar page; without a day it stands for the whole month.
defineProps<{ month: string; day?: number; today?: boolean }>();
</script>

<template>
  <span class="flex h-9 w-8 shrink-0 flex-col items-center overflow-hidden rounded-[0.5625rem] bg-white shadow-[0_0_0_0.5px_var(--brief-sep),0_1px_2px_rgb(0_0_0/0.06)]">
    <span class="w-full text-center text-[0.5rem] leading-[0.6875rem] font-semibold tracking-wide uppercase" :class="today ? 'bg-(--brief-red) text-white' : 'text-(--brief-red)'">
      {{ month }}
    </span>
    <span v-if="day" class="text-[0.9375rem] leading-[1.3125rem] font-medium text-(--brief-label)">{{ day }}</span>
    <span v-else class="text-[0.6875rem] leading-[1.3125rem] text-(--brief-secondary)">içi</span>
  </span>
</template>
