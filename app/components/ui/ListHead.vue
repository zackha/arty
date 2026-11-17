<script setup lang="ts">
// A list pane's head, measured on WhatsApp's: the title as its Calls tab sets one, and a round + button. `#tooltip` fills
// the button's tooltip.
defineProps<{ title: string }>();
const emit = defineEmits<{ add: [] }>();
</script>

<template>
  <div class="flex items-center justify-between gap-2">
    <div class="text-[1.375rem]/7 font-[420] text-neutral-950">{{ title }}</div>

    <UTooltip :disabled="!$slots.tooltip" :ui="{ content: 'h-auto flex-col items-start gap-0 py-1.5' }">
      <button type="button" class="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-blue-500 hover:bg-blue-600" @click="emit('add')">
        <UiSystemIcon name="plus" weight="medium" class="size-4 text-white" />
      </button>
      <template #content>
        <slot name="tooltip" />
      </template>
    </UTooltip>
  </div>
</template>
