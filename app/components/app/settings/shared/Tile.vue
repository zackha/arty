<script setup lang="ts">
// An icon as macOS 27's settings draw them: a white SF Symbol on a colour tile, lit from the top. 20pt in a sidebar or a
// row, 26pt heading a pane.
defineProps<{ icon: string; color: string; large?: boolean }>();
</script>

<template>
  <span
    class="grid shrink-0 place-items-center text-white shadow-[inset_0_0.5px_0_rgb(255_255_255/0.35),inset_0_0_0_0.5px_rgb(0_0_0/0.08)]"
    :class="large ? 'size-6.5 squircle-[0.375rem]' : 'size-5 squircle-[0.3125rem]'"
    :style="{ background: `linear-gradient(color-mix(in srgb, ${color} 72%, white), ${color})` }">
    <UiSystemIcon :name="icon" weight="semibold" :class="large ? 'size-4.25' : 'size-3.25'" />
  </span>
</template>
