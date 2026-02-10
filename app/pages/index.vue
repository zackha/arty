<!-- app/pages/index.vue -->
<script setup lang="ts">
const user = useSupabaseUser();
const showApp = computed(() => !!user.value && user.value.user_metadata?.onboarding_done === true);
</script>

<template>
  <Landing v-if="!showApp" />
  <App v-else />
</template>
