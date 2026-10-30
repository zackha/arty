<script setup lang="ts">
definePageMeta({ middleware: "auth", key: "/" });

const user = useSupabaseUser();
// Signed out in the desktop app, this page is only passed through on the way to /login
const { isElectron } = useDesktopPlatform();
</script>

<template>
  <div v-if="!user && isElectron" />
  <Landing v-else-if="!user" />
  <App v-else />
</template>
