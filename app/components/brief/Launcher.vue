<script setup lang="ts">
// The rail's "Günlük özet" button, under Notlar, with a red count of what is waiting on the person; it keeps the brief
// loaded for that count on every pane. Hidden when the organization has the brief off.
const { enabled, expected, load, show, flush } = useDailyBrief();
const pane = useState("pane");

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
    <button
      type="button"
      class="rail-button"
      :aria-current="pane === 'brief' ? 'page' : undefined"
      :aria-label="expected.length ? `Günlük özet, ${expected.length} iş bekliyor` : 'Günlük özet'"
      @click="show">
      <UiSystemIcon name="knot" weight="semibold" class="brief-knot size-6" />
      <UiCountBadge :count="expected.length" small class="rail-badge bg-[#ff3b30]" />
    </button>
  </UTooltip>
</template>
