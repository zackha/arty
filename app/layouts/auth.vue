<!-- app/layouts/auth.vue -->
<script setup lang="ts">
const route = useRoute();
const isLandingRoute = computed(() => route.path === "/");
</script>

<template>
  <section v-if="isLandingRoute" class="min-h-screen">
    <slot />
  </section>
  <section v-else class="flex h-screen flex-col items-center justify-center text-center">
    <NuxtLink to="/" class="mb-2"><UIcon name="i-akar-icons-augmented-reality" class="size-8 text-black/30" /> </NuxtLink>
    <NuxtLink to="/" class="mb-3 text-2xl">rA9</NuxtLink>
    <slot />
  </section>
</template>
