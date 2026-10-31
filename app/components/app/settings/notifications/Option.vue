<script setup lang="ts">
defineProps<{ title: string; description: string }>();
const enabled = defineModel<boolean>({ required: true });
</script>

<template>
  <div class="flex items-center justify-between rounded-lg border border-black/15 p-3">
    <div>
      <p class="text-sm font-medium">{{ title }}</p>
      <p class="text-xs text-black/40">{{ description }}</p>
    </div>
    <button
      type="button"
      class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none"
      :class="enabled ? 'bg-black' : 'bg-black/20'"
      @click="enabled = !enabled">
      <span
        class="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200"
        :class="enabled ? 'translate-x-4' : 'translate-x-0'" />
    </button>
  </div>
</template>
