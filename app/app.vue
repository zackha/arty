<script setup lang="ts">
const user = useSupabaseUser();
const layoutName = computed(() => (user.value ? "app" : "auth"));
</script>

<template>
  <UApp>
    <div class="mx-auto max-w-xl my-6">
      <NuxtLayout :name="layoutName">
        <NuxtPage />
      </NuxtLayout>
    </div>
  </UApp>
</template>

<style>
.page-enter-active,
.page-leave-active {
  transition: opacity 150ms;
}
.page-enter-from,
.page-leave-to {
  opacity: 0;
}
</style>
