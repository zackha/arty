<script setup lang="ts">
defineProps<{ muted?: boolean }>();
</script>

<!-- Small squares marking a section's top corners -->
<template>
  <span
    class="pointer-events-none absolute inset-[round(1.25rem,2px)] before:absolute before:top-0 before:left-0 before:size-[round(0.5rem,2px)] after:absolute after:top-0 after:right-0 after:size-[round(0.5rem,2px)]"
    :class="muted ? 'before:bg-black/16 after:bg-black/16' : 'before:bg-blue-500 after:bg-blue-500'" />
</template>
