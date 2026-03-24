<!-- app/app.vue -->
<script setup lang="ts">
import { Toaster } from "vue-sonner";
</script>

<template>
  <UApp>
    <NuxtPage />
    <Toaster
      position="bottom-right"
      :toastOptions="{
        class: 'text-xs text-zinc-900',
      }"
    />
  </UApp>
</template>
