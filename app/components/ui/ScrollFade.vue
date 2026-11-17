<script setup lang="ts">
// A scroll area that fades and blurs out at whichever edge still has more to show, as Apple's Liquid Glass edges do
// (.scroll-edge); clicking an edge scrolls to it. The edge melts into the background behind the area, so it takes that
// colour, named as in the theme (Tailwind writes a theme colour's variable only once a class uses that colour).
// With `endDistance`, `end` fires whenever the bottom is closer than that many pixels: as it scrolls, and as it or its
// content resizes (a page that came in too short to fill the area asks for the next).
const props = defineProps<{ color: "white" | "zinc-50" | "desert-storm-25" | "desert-storm-50"; endDistance?: number }>();
const emit = defineEmits<{ end: [] }>();

const area = ref<HTMLElement>();
const content = ref<HTMLElement>();
const atTop = ref(true);
const atBottom = ref(true);

const measure = () => {
  const el = area.value!;
  const left = el.scrollHeight - el.scrollTop - el.clientHeight;
  atTop.value = el.scrollTop < 8;
  atBottom.value = left < 8;
  if (props.endDistance !== undefined && left < props.endDistance) emit("end");
};

// The area resizes with the window, the content as rows load or fold; both report once on observe
let observer: ResizeObserver | undefined;
onMounted(() => {
  observer = new ResizeObserver(measure);
  observer.observe(area.value!);
  observer.observe(content.value!);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <!-- Anything brought into view (a linked comment, the caret as one types) stops clear of the edges, as tall as they are.
       A click on an edge scrolls without taking the focus, as a scrollbar does: the edge leaves once it has scrolled, and
       focus would fall to the page, out of the field one was typing in. -->
  <div ref="area" class="scroll-py-14 overflow-y-auto" :style="{ '--fade': `var(--color-${color})` }" @scroll="measure">
    <Transition name="fade">
      <button
        v-if="!atTop"
        type="button"
        aria-label="Yukarı kaydır"
        data-edge="top"
        class="scroll-edge sticky top-0 z-10 -mb-14 block h-14 w-full cursor-pointer"
        @mousedown.prevent
        @click="area!.scrollTo({ top: 0, behavior: 'smooth' })">
        <span /><span /><span /><span />
      </button>
    </Transition>

    <div ref="content"><slot /></div>

    <Transition name="fade">
      <button
        v-if="!atBottom"
        type="button"
        aria-label="Aşağı kaydır"
        data-edge="bottom"
        class="scroll-edge sticky bottom-0 z-10 -mt-14 block h-14 w-full cursor-pointer"
        @mousedown.prevent
        @click="area!.scrollTo({ top: area!.scrollHeight, behavior: 'smooth' })">
        <span /><span /><span /><span />
      </button>
    </Transition>
  </div>
</template>
