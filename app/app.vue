<script setup lang="ts">
import { Toaster } from "vue-sonner";

useHead({
  title: "Skarp",
});
</script>

<template>
  <UApp>
    <NuxtPage />
    <Toaster
      position="bottom-right"
      :toastOptions="{
        class: ' text-zinc-900',
      }" />
  </UApp>
</template>
