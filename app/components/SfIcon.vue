<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    name: string;
    weight?: "regular" | "ultralight" | "thin" | "light" | "medium" | "semibold" | "bold" | "heavy" | "black";
    title?: string;
    decorative?: boolean;
  }>(),
  {
    weight: "regular",
    title: undefined,
    decorative: true,
  },
);

const source = computed(() => `/icons/sf/${props.name}${props.weight === "regular" ? "" : `-${props.weight}`}.svg`);
const ariaHidden = computed(() => (props.decorative && !props.title ? "true" : undefined));
const ariaLabel = computed(() => {
  if (props.decorative && !props.title) return undefined;
  return props.title ?? props.name;
});
const maskStyle = computed(() => ({
  backgroundColor: "currentColor",
  display: "inline-block",
  flexShrink: "0",
  mask: `url(${source.value}) center / contain no-repeat`,
  WebkitMask: `url(${source.value}) center / contain no-repeat`,
}));
</script>

<template>
  <span :style="maskStyle" :title="title" :aria-hidden="ariaHidden" :aria-label="ariaLabel" :role="ariaLabel ? 'img' : undefined" />
</template>
