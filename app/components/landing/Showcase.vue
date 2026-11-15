<script setup lang="ts">
const { state } = useLandingDemo();

const TABS = [
  { key: "tickets", label: "Talepler", icon: "archivebox", on: "archivebox.fill" },
  { key: "messages", label: "Mesajlar", icon: "ellipsis.bubble", on: "ellipsis.bubble.fill" },
  { key: "notes", label: "Notlar", icon: "bookmark", on: "bookmark.fill" },
  { key: "brief", label: "Günlük özet", icon: "knot", on: "knot" },
] as const;

const current = computed(() => (state.sheet ? "brief" : state.pane));

const select = (key: (typeof TABS)[number]["key"]) => {
  if (key === "brief") {
    state.pane = "tickets";
    state.sheet = true;
  } else {
    state.pane = key;
    state.sheet = false;
  }
};
</script>

<template>
  <!-- The panel is 22 x 16 squares; the square, the tab height and the window's margin are one measure. The selected tab opens into the stage. -->
  <LandingSection off class="max-lg:[--g:round(1rem,1px)]">
    <h2 class="landing-title text-center">İndirmeden önce deneyin<span class="landing-stop">.</span></h2>
    <p
      class="landing-lead mt-[round(1rem,2px)] mb-[round(3rem,2px)] text-center leading-[round(1.75rem,2px)] text-balance max-lg:mb-[round(2rem,2px)] max-lg:leading-[round(1.625rem,2px)]">
      Bu pencere çalışıyor: taleplere tıklayın, yorum yazın, özetten onay verin. Veriler örnektir.
    </p>
    <div class="landing-panel landing-grid max-lg:bg-size-[auto,3.5rem_3.5rem,3.5rem_3.5rem,auto]">
      <div class="grid grid-cols-4" role="tablist" aria-label="Ürün görünümü" @keydown="moveLandingTab">
        <button
          v-for="tab in TABS"
          :key="tab.key"
          type="button"
          role="tab"
          :aria-selected="tab.key === current"
          :tabindex="tab.key === current ? 0 : -1"
          class="flex h-(--g) cursor-pointer items-center justify-center gap-2 bg-desert-storm-50 px-3 text-[1.0625rem] tracking-[-0.016em] text-black/60 not-first:shadow-rule-left hover:bg-desert-storm-100 hover:text-zinc-900 focus-visible:-outline-offset-4 aria-selected:bg-transparent aria-selected:text-white aria-selected:shadow-none max-lg:h-[round(3.5rem,2px)] max-lg:flex-col max-lg:gap-0.5 max-lg:px-1 max-lg:text-[0.75rem]"
          @click="select(tab.key)">
          <UiSystemIcon :name="tab.key === current ? tab.on : tab.icon" weight="semibold" class="size-[round(1.25rem,2px)]" :class="{ 'brief-knot': tab.icon === 'knot' }" />{{
            tab.label
          }}
        </button>
      </div>
      <div class="relative overflow-hidden p-(--g)" role="tabpanel" :aria-label="TABS.find((tab) => tab.key === current)!.label">
        <LandingDemoFrame />
      </div>
    </div>
  </LandingSection>
</template>
