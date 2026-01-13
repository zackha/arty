<script setup lang="ts">
defineProps<{ user?: { first_name?: string; last_name?: string } }>();
</script>

<template>
  <header class="flex items-center justify-between border-b border-dotted border-black/30 p-3">
    <div class="text-xs opacity-60"></div>

    <NuxtLink to="/profile" class="px-1 py-0.5 hover:bg-red-600 hover:text-white">
      {{ [user?.first_name, user?.last_name].filter(Boolean).join(" ") }}
    </NuxtLink>
  </header>
</template>
