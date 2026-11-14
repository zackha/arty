<script setup lang="ts">
// An unread count on a pill, as chat lists show one: nothing at 0, "99+" past 99. Its colour and place are the caller's.
defineProps<{ count?: number | null }>();
</script>

<template>
  <span v-if="count" class="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-bold text-white tabular-nums">
    {{ count > 99 ? "99+" : count }}
  </span>
</template>
