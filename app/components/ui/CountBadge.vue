<script setup lang="ts">
// An unread count on a pill, as chat lists show one: nothing at 0, "99+" past 99. Its colour and place are the caller's;
// `small` is the size WhatsApp puts on its rail.
defineProps<{ count?: number | null; small?: boolean }>();
</script>

<template>
  <span
    v-if="count"
    class="flex shrink-0 items-center justify-center rounded-full font-bold text-white tabular-nums"
    :class="small ? 'h-4.5 min-w-4.5 px-1.25 text-[0.6875rem]' : 'h-5 min-w-5 px-1.5 text-xs'">
    {{ count > 99 ? "99+" : count }}
  </span>
</template>
