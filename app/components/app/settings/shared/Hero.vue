<script setup lang="ts">
// The top of a pane about one thing (a person, the organization, Arty), as macOS 27's Apple Account pane opens: its
// 96pt picture (`media`), its name, and a line under it.
defineProps<{ title: string; description?: string }>();
</script>

<template>
  <header class="flex flex-col items-center pt-2.5 pb-5.5 text-center">
    <slot name="media" />
    <h2 class="mt-2.5 text-xl font-bold tracking-tight">{{ title }}</h2>
    <p v-if="description" class="text-black/50">{{ description }}</p>
  </header>
</template>
