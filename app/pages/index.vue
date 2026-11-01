<script setup lang="ts">
definePageMeta({ middleware: "auth", key: "/" });

const user = useSupabaseUser();
// Signed out in the desktop app, this page is only passed through on the way to /login
const { isElectron } = useDesktopPlatform();
</script>

<!-- One root that stays put: the page transition belongs to it, so signing in or out swaps what is inside at once
     instead of transitioning between App and Landing, which left the landing stuck invisible -->
<template>
  <div>
    <div v-if="!user && isElectron" />
    <LazyLanding v-else-if="!user" />
    <App v-else />
  </div>
</template>
