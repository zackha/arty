<script setup lang="ts">
const user = useSupabaseUser();

watch(
  user,
  () => {
    if (user.value) {
      return;
    }
  },
  { immediate: true },
);
</script>

<template>
  <pre>{{ user }}</pre>
</template>
