<script setup lang="ts">
definePageMeta({ middleware: "auth", key: () => "/", alias: ["/ticket/:number"] });

const user = useSupabaseUser();
</script>

<template>
  <Landing v-if="!user" />
  <App v-else />
</template>
