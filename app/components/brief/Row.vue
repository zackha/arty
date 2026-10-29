<script setup lang="ts">
// One row of a brief group: optional tile, title and subline that expand the row, and what sits on the right.
defineProps<{ title: string; sub?: string; divider?: boolean; open?: boolean; inset?: boolean }>();
defineEmits<{ toggle: [] }>();
</script>

<template>
  <div class="relative">
    <div v-if="divider" class="absolute top-0 right-0 h-px origin-top scale-y-50 bg-(--brief-sep)" :class="inset ? 'left-[4.25rem]' : 'left-5'" />
    <div class="flex min-h-16 items-center gap-4 py-3.5 pr-4 pl-5">
      <slot name="tile" />
      <button type="button" class="min-w-0 flex-1 cursor-pointer py-0.5 text-left" :aria-expanded="open" @click="$emit('toggle')">
        <div class="text-[1.0625rem] leading-[1.375rem] tracking-[-0.026em] text-(--brief-label)">{{ title }}</div>
        <div v-if="sub" class="mt-px text-[0.9375rem] leading-5 tracking-[-0.015em] text-(--brief-secondary)">{{ sub }}</div>
      </button>
      <slot />
    </div>
    <div v-if="open" class="pr-5 pb-4" :class="inset ? 'pl-[4.25rem]' : 'pl-5'">
      <slot name="detail" />
    </div>
  </div>
</template>
