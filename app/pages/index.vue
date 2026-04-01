<script setup lang="ts">
definePageMeta({ middleware: "auth" });

const user = useSupabaseUser();
const showApp = computed(() => !!user.value);
</script>

<template>
  <Landing v-if="!showApp" />
  <App v-else />
</template>
