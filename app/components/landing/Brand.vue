<script setup lang="ts">
defineProps<{ dark?: boolean }>();
</script>

<template>
  <NuxtLink
    to="/#top"
    aria-label="Arty ana sayfa"
    class="flex items-center gap-2 rounded-lg text-[1.375rem] leading-[round(1.75rem,2px)] tracking-[-0.03em]"
    :class="dark ? 'font-medium' : 'font-semibold'">
    <img src="/logo.svg" alt="" class="size-[round(1.75rem,2px)] select-none" :class="{ invert: dark }" />Arty
  </NuxtLink>
</template>
