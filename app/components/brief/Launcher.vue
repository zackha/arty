<script setup lang="ts">
// The bottom-right "Günlük özet" button, with how many things are waiting on the person. Hidden when the
// organization has the brief off.
const { enabled, open, expected, load, show, flush } = useDailyBrief();
const route = useRoute();

// While work is waiting on the person, the label takes turns with saying so, every few seconds
const hint = ref(false);
let hintTimer: ReturnType<typeof setInterval> | undefined;
watch(
  () => expected.value.length > 0 && !open.value,
  (waiting) => {
    clearInterval(hintTimer);
    hint.value = false;
    if (waiting) hintTimer = setInterval(() => (hint.value = !hint.value), 10_000);
  },
  { immediate: true },
);

// Loaded once, then refreshed when the window comes back, at most once a minute
let loadedAt = 0;
const refresh = () => {
  loadedAt = Date.now();
  void load();
};
const onVisible = () => {
  if (document.visibilityState === "visible" && Date.now() - loadedAt >= 60_000) refresh();
};
onMounted(() => {
  // The morning email's link opens the brief, once
  if (route.query.brief !== undefined) {
    open.value = true;
    void navigateTo({ query: {} }, { replace: true });
  }
  document.addEventListener("visibilitychange", onVisible);
  // Actions still waiting out their undo seconds go out if the window closes
  window.addEventListener("pagehide", flush);
  refresh();
});
onBeforeUnmount(() => {
  clearInterval(hintTimer);
  document.removeEventListener("visibilitychange", onVisible);
  window.removeEventListener("pagehide", flush);
});
</script>

<template>
  <button
    v-if="enabled"
    type="button"
    :aria-label="`Günlük özeti aç, ${expected.length} iş bekliyor`"
    class="brief brief-solid brief-press fixed right-7 bottom-7 z-30 flex h-[3.25rem] cursor-pointer items-center gap-2.5 rounded-full pr-3.5 pl-5 text-[1.0625rem] font-semibold text-black"
    @click="show">
    <!-- The two labels trade widths, so the button grows to the longer one and back -->
    <span class="flex">
      <span
        v-for="(label, i) in ['Günlük özet', 'Sizi bekleyen işler']"
        :key="label"
        class="grid transition-[grid-template-columns,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
        :class="hint === (i === 1) ? 'grid-cols-[1fr]' : 'grid-cols-[0fr] opacity-0'">
        <span class="overflow-hidden whitespace-nowrap">{{ label }}</span>
      </span>
    </span>
    <span v-if="expected.length" class="flex h-[1.375rem] min-w-[1.375rem] items-center justify-center rounded-full bg-(--brief-red) px-1.5 text-[0.8125rem] text-white">
      {{ expected.length }}
    </span>
    <UiSystemIcon v-else name="checkmark.circle.fill" weight="medium" class="size-[1.375rem] text-(--brief-green)" />
  </button>
  <BriefSheet />
</template>
