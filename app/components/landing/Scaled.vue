<script setup lang="ts">
// Fits a window drawn in rem to its box. The page's rem already follows the width, so at most laptop sizes the scale stays 1.
// Below 620px the window swaps to its narrow layout. Sizes are rem, width first.
const props = defineProps<{ size: [number, number]; compactSize: [number, number] }>();

const box = ref<HTMLElement>();
const width = ref(0);
const rem = ref(16);
const compact = computed(() => width.value > 0 && width.value < 620);
const size = computed(() => (compact.value ? props.compactSize : props.size));
// A rounding error away from 1 is 1: a window scaled by 1.0002 would only blur its text
const scale = computed(() => {
  const fit = width.value / (size.value[0] * rem.value);
  return Math.abs(fit - 1) < 0.005 ? 1 : fit;
});

const measure = () => {
  width.value = box.value!.getBoundingClientRect().width;
  rem.value = parseFloat(getComputedStyle(document.documentElement).fontSize);
};

let observer: ResizeObserver | undefined;
onMounted(() => {
  observer = new ResizeObserver(measure);
  observer.observe(box.value!);
  measure();
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div ref="box" class="relative overflow-hidden" :style="width ? { height: `${Math.round((width * size[1]) / size[0])}px` } : { aspectRatio: `${size[0]} / ${size[1]}` }">
    <div
      class="absolute top-0 left-0 origin-top-left"
      :class="{ compact, invisible: !width }"
      :style="{ width: `${size[0]}rem`, height: `${size[1]}rem`, transform: `scale(${scale})` }">
      <slot />
    </div>
  </div>
</template>
