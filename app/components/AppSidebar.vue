<script setup lang="ts">
defineProps<{ organization?: { name?: string } }>();
</script>

<template>
  <aside class="shrink-0 border-r border-dotted border-black/30 p-3 bg-black/5">
    <div class="flex h-full flex-col justify-between">
      <div class="text-xs opacity-60"></div>
      <NuxtLink to="/settings" class="px-1 py-0.5 hover:bg-red-600 hover:text-white">
        {{ organization?.name }}
      </NuxtLink>
    </div>
  </aside>
</template>
