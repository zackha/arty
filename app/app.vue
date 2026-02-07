<!-- app/app.vue -->
<script setup lang="ts">
import { Toaster } from "vue-sonner";
const user = useSupabaseUser();
const route = useRoute();

const AUTH_LAYOUT_ROUTES = ["/login", "/confirm", "/onboarding"];
const isAuthLayoutRoute = computed(() => AUTH_LAYOUT_ROUTES.some((path) => route.path === path || route.path.startsWith(`${path}/`)));
const layoutName = computed(() => (isAuthLayoutRoute.value ? "auth" : user.value ? "app" : "auth"));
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
