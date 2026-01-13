<script setup lang="ts">
defineProps<{ organization?: { name?: string } }>();
</script>

<template>
  <aside class="shrink-0 border-r border-dotted border-black/30 bg-black/5 p-3">
    <div class="flex h-full flex-col justify-between">
      <NuxtLink to="/" class="size-5">
        <UIcon name="i-dinkie-icons-keycap-number-sign-filled" class="size-5 text-black/50" />
      </NuxtLink>

      <NuxtLink to="/settings" class="px-1 py-0.5 hover:bg-red-600 hover:text-white">
        {{ organization?.name }}
      </NuxtLink>
    </div>
  </aside>
</template>
