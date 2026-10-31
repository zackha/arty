<script setup lang="ts">
// Signed-out screens have no App.vue around them, so the desktop app's strip that drags the window lives here too.
const { titleStrip: strip } = useDesktopPlatform();
</script>

<template>
  <section class="flex h-screen flex-col items-center justify-center text-center">
    <div v-if="strip" class="fixed inset-x-0 top-0 z-10 [-webkit-app-region:drag]" :style="{ height: `${strip}px` }" />
    <slot />
  </section>
</template>
