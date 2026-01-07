<script setup lang="ts">
const config = useRuntimeConfig();
</script>

<template>
  <div class="flex items-center justify-center text-neutral-400 py-6">raysdesk v{{ config.public.version }}</div>
</template>
