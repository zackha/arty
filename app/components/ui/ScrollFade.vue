<script setup lang="ts">
// A scroll area that fades out at whichever edge still has more to show; clicking a fade scrolls to that edge.
// The fade melts into the background behind the area, so it takes that colour.
defineProps<{ color: "white" | "desert-storm-50" }>();

const FADES = {
  white: { top: "from-white", bottom: "to-white" },
  "desert-storm-50": { top: "from-desert-storm-50", bottom: "to-desert-storm-50" },
};

const area = ref<HTMLElement>();
const content = ref<HTMLElement>();
const atTop = ref(true);
const atBottom = ref(true);

const measure = () => {
  const el = area.value!;
  atTop.value = el.scrollTop < 8;
  atBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < 8;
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
  <div ref="area" class="overflow-y-auto" @scroll="measure">
    <Transition name="fade">
      <button
        v-if="!atTop"
        type="button"
        aria-label="Yukarı kaydır"
        class="sticky top-0 z-10 -mb-14 block h-14 w-full cursor-pointer bg-linear-to-b to-transparent"
        :class="FADES[color].top"
        @click="area!.scrollTo({ top: 0, behavior: 'smooth' })" />
    </Transition>

    <div ref="content"><slot /></div>

    <Transition name="fade">
      <button
        v-if="!atBottom"
        type="button"
        aria-label="Aşağı kaydır"
        class="sticky bottom-0 z-10 -mt-14 block h-14 w-full cursor-pointer bg-linear-to-b from-transparent"
        :class="FADES[color].bottom"
        @click="area!.scrollTo({ top: area!.scrollHeight, behavior: 'smooth' })" />
    </Transition>
  </div>
</template>
