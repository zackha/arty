<script setup lang="ts">
// The rail's "Günlük özet" button, under Notlar, with a red count of what is waiting on the person. Hidden when the
// organization has the brief off.
const { enabled, open, expected, load, show, flush } = useDailyBrief();
const route = useRoute();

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
  document.removeEventListener("visibilitychange", onVisible);
  window.removeEventListener("pagehide", flush);
});
</script>

<template>
  <UTooltip v-if="enabled" :content="{ side: 'right' }" text="Günlük özet">
    <button type="button" class="rail-button" :aria-label="expected.length ? `Günlük özet, ${expected.length} iş bekliyor` : 'Günlük özet'" @click="show">
      <UiSystemIcon name="knot" weight="semibold" class="brief-knot size-6" />
      <UiCountBadge :count="expected.length" small class="rail-badge bg-[#ff3b30]" />
    </button>
  </UTooltip>
  <BriefSheet />
</template>
