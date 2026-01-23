<!-- app/app.vue -->
<script setup lang="ts">
const user = useSupabaseUser();
const layoutName = computed(() => (user.value ? "app" : "auth"));
</script>

<template>
  <UApp>
    <UMain>
      <NuxtLayout :name="layoutName">
        <NuxtPage />
      </NuxtLayout>
    </UMain>
  </UApp>
</template>
