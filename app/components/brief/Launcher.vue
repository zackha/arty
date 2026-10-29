<script setup lang="ts">
// The bottom-right "Günlük özet" button, with how many things are waiting on the person. Hidden when the
// organization has the brief off.
const { enabled, expected, load, show, flush } = useDailyBrief();

// Loaded once, then refreshed when the window comes back, at most once a minute
let loadedAt = 0;
const refresh = () => {
  loadedAt = Date.now();
  void load();
};
const onVisible = () => {
  if (document.visibilityState === "visible" && Date.now() - loadedAt >= 60_000) refresh();
};
// Actions still waiting out their undo seconds go out if the window closes
onMounted(() => {
  refresh();
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("pagehide", flush);
});
onBeforeUnmount(() => {
  document.removeEventListener("visibilitychange", onVisible);
  window.removeEventListener("pagehide", flush);
});
</script>

<template>
  <button
    v-if="enabled"
    type="button"
    :aria-label="`Günlük özeti aç, ${expected.length} iş bekliyor`"
    class="brief brief-glass brief-press fixed right-7 bottom-7 z-30 flex h-[3.25rem] cursor-pointer items-center gap-2.5 rounded-full pr-3.5 pl-5 text-[1.0625rem] font-semibold text-black"
    @click="show">
    Günlük özet
    <span v-if="expected.length" class="flex h-[1.375rem] min-w-[1.375rem] items-center justify-center rounded-full bg-(--brief-red) px-1.5 text-[0.8125rem] text-white">
      {{ expected.length }}
    </span>
    <UiSystemIcon v-else name="checkmark.circle.fill" weight="medium" class="size-[1.375rem] text-(--brief-green)" />
  </button>
  <BriefSheet />
</template>
