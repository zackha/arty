<script setup lang="ts">
definePageMeta({ middleware: "auth", key: () => "/" });

const user = useSupabaseUser();
</script>

<template>
  <Landing v-if="!user" />
  <App v-else />
</template>
