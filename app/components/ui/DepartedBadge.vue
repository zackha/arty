<script setup lang="ts">
// "Ayrıldı" beside the name of someone who has left the organization; nothing for everyone else. UiAvatar draws them as
// a ghost, this says why.
defineProps<{ user?: Person | null }>();
</script>

<template>
  <span v-if="user?.deactivated_at" class="shrink-0 rounded-full px-1.75 text-xs/5 font-medium text-black/55 ring ring-black/15 ring-inset">Ayrıldı</span>
</template>
