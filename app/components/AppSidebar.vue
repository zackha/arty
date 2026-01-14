<script setup lang="ts">
defineProps<{ data?: { first_name?: string; last_name?: string; organization?: { name?: string } } }>();
</script>

<template>
  <aside class="shrink-0 p-3">
    <div class="flex h-full flex-col justify-between">
      <NuxtLink to="/profile" class="px-1 py-0.5 hover:bg-red-600 hover:text-white">
        {{ [data?.first_name, data?.last_name].filter(Boolean).join(" ") }}
      </NuxtLink>

      <NuxtLink to="/settings" class="px-1 py-0.5 hover:bg-red-600 hover:text-white">
        {{ data?.organization?.name }}
      </NuxtLink>
    </div>
  </aside>
</template>
