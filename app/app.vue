<!-- app/app.vue -->
<script setup lang="ts">
const user = useSupabaseUser();
const layoutName = computed(() => (user.value ? "app" : "auth"));
</script>

<template>
  <UApp>
    <div class="mx-auto max-w-3xl my-6">
      <NuxtLayout :name="layoutName">
        <NuxtPage />
      </NuxtLayout>
    </div>
  </UApp>
</template>
