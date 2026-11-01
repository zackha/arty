<script setup lang="ts">
const { platform, isElectron, runtimeLabel } = useDesktopPlatform();

const downloads = {
  mac: {
    title: "Arty artık Mac'te",
    body: "Tarayıcı sekmeleri arasında aramayın. Arty kendi penceresinde açılır, gelen aramalarda Dock'ta sizi uyarır.",
    label: "Mac için indir",
    logo: { src: "/apple-logo.svg", class: "-mt-0.5 h-3.25 w-auto" },
    other: { href: "/downloads/win", label: "Windows'ta da var" },
  },
  win: {
    title: "Arty artık Windows'ta",
    body: "Tarayıcı sekmeleri arasında aramayın. Arty kendi penceresinde açılır, bildirimleri masaüstünüze getirir ve kendini güncel tutar.",
    label: "Windows için indir",
    logo: { src: "/windows-logo.svg", class: "size-3.5" },
    other: { href: "/downloads/mac", label: "Mac'te de var" },
  },
};

// Web visitors on Mac or Windows get a nudge to the desktop app; the app itself and other systems keep the orb.
const download = !isElectron && platform ? downloads[platform] : null;
</script>

<template>
  <div class="bg-desert-storm-50 flex h-full flex-col items-center justify-between px-6 py-10 text-center">
    <div />

    <div v-if="download" class="flex w-full max-w-[26.875rem] flex-col items-center rounded-[1.75rem] bg-white px-8 pt-10 pb-8">
      <img src="/desktop-app.svg" alt="" aria-hidden="true" class="h-30 w-45 select-none" />

      <p class="mt-8 text-[1.625rem] leading-tight text-balance">{{ download.title }}</p>
      <p class="mt-3 text-[0.9375rem] leading-relaxed text-balance text-black/60">{{ download.body }}</p>

      <a :href="`/downloads/${platform}`" class="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-blue-500 px-5 text-[0.9375rem] font-medium text-white hover:bg-blue-600">
        <img :src="download.logo.src" alt="" aria-hidden="true" :class="download.logo.class" />
        <span>{{ download.label }}</span>
      </a>
      <a :href="download.other.href" class="mt-3 text-[0.8125rem] text-black/45 underline decoration-black/20 underline-offset-2 hover:text-black/70">{{ download.other.label }}</a>
    </div>

    <div v-else class="flex flex-col items-center">
      <UiOrbLogo class="size-44" />

      <p class="mt-4 text-4xl font-light">{{ runtimeLabel }}</p>
      <p class="mt-4 text-black/70">Talepleri yönetin, öncelikleri belirleyin, ilerlemeyi tek yerden takip edin.</p>
    </div>

    <div class="flex items-center gap-2 text-black/50">
      <UiSystemIcon name="lock" weight="medium" class="size-5" />
      <p>Talepleriniz, ekip içinde güvenli şekilde görüntülenir.</p>
    </div>
  </div>
</template>
