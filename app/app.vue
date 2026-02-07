<!-- app/app.vue -->
<script setup lang="ts">
import { Toaster } from "vue-sonner";
const user = useSupabaseUser();
const route = useRoute();
const layoutName = computed(() => (route.path === "/onboarding" || route.path === "/confirm" || route.path === "/login" ? "auth" : user.value ? "app" : "auth"));
</script>

<template>
  <UApp>
    <UMain>
      <NuxtLayout :name="layoutName">
        <NuxtPage />
        <Toaster
          position="bottom-right"
          :toastOptions="{
            class: 'font-courier-prime text-xs text-zinc-900',
          }"
        />
      </NuxtLayout>
    </UMain>
  </UApp>
</template>
