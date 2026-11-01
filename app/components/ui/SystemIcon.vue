<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    name: string;
    weight?: "regular" | "ultralight" | "thin" | "light" | "medium" | "semibold" | "bold" | "heavy" | "black";
    title?: string;
  }>(),
  {
    weight: "regular",
    title: undefined,
  },
);

const source = computed(() => `/icons/${props.name}${props.weight === "regular" ? "" : `-${props.weight}`}.svg`);
const maskStyle = computed(() => ({
  backgroundColor: "currentColor",
  display: "inline-block",
  flexShrink: "0",
  mask: `url(${source.value}) center / contain no-repeat`,
  WebkitMask: `url(${source.value}) center / contain no-repeat`,
}));
</script>

<template>
  <span :style="maskStyle" :title="title" :aria-hidden="title ? undefined : 'true'" :aria-label="title" :role="title ? 'img' : undefined" />
</template>
