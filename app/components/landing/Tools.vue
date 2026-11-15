<script setup lang="ts">
const ROWS = [
  { old: "Mail zincirleri", icon: "archivebox", now: "Talepler" },
  { old: "WhatsApp grupları", icon: "ellipsis.bubble", now: "Mesajlar" },
  { old: "Excel takip tabloları", icon: "knot", now: "Günlük özet" },
  { old: "Ayrı görüşme uygulamaları", icon: "video.fill", now: "Görüşme" },
  { old: "Masadaki notlar", icon: "bookmark", now: "Notlar" },
];
</script>

<template>
  <LandingSection>
    <h2
      class="mb-[round(2.5rem,2px)] text-center text-[2rem] leading-[round(2.5rem,2px)] tracking-[-0.025em] text-balance max-lg:mb-[round(2rem,2px)] max-lg:text-[1.625rem] max-lg:leading-[round(2rem,2px)]">
      Dağınık araçlar yerine tek pencere<span class="landing-stop">.</span>
    </h2>
    <ul class="landing-cells grid-cols-5 max-lg:grid-cols-1">
      <li
        v-for="row in ROWS"
        :key="row.now"
        class="flex flex-col items-center gap-[round(0.5rem,2px)] px-2 py-[round(2rem,2px)] text-center max-lg:flex-row max-lg:justify-between max-lg:gap-4 max-lg:p-[round(1rem,2px)] max-lg:text-left">
        <span class="text-[0.9375rem] leading-[round(1.25rem,2px)] tracking-[-0.006em] text-black/60">{{ row.old }}</span>
        <b class="flex items-center gap-2 text-[1.125rem] leading-[round(1.5rem,2px)] font-normal tracking-[-0.012em] max-lg:shrink-0 max-lg:text-base">
          <UiSystemIcon :name="row.icon" weight="semibold" class="size-[round(1.25rem,2px)]" :class="{ 'brief-knot': row.icon === 'knot' }" />{{ row.now }}
        </b>
      </li>
    </ul>
  </LandingSection>
</template>
