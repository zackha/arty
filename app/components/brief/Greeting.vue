<script setup lang="ts">
// The brief's hello, the knot then the words, centred: the pane's h1 and the landing sample's h3
defineProps<{ as: "h1" | "h3"; text: string }>();
</script>

<template>
  <component
    :is="as"
    class="flex items-center justify-center gap-[0.3em] px-5 font-[Georgia,serif] text-[1.6875rem] leading-[2.0625rem] font-normal tracking-[-0.012em] text-(--brief-label)">
    <UiSystemIcon name="knot" weight="semibold" class="brief-knot size-[2.1875rem]" />
    {{ text }}
  </component>
</template>
