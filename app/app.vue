<!-- app/app.vue -->
<script setup lang="ts">
const user = useSupabaseUser();
const layoutName = computed(() => (user.value ? "app" : "auth"));
</script>

<template>
  <UApp>
    <UContainer>
      <NuxtLayout :name="layoutName">
        <NuxtPage />
      </NuxtLayout>
    </UContainer>
  </UApp>
</template>
