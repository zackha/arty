<!-- app/components/AppFooter.vue -->
<script setup lang="ts">
const config = useRuntimeConfig();
</script>

<template>
  <div class="flex items-center justify-center text-black/30 py-6">raysdesk v{{ config.public.version }}</div>
</template>
