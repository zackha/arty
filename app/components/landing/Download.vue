<script setup lang="ts">
// The download block of the hero, the start section, the footer and the Talep yönetimi page
withDefaults(defineProps<{ align?: "center" | "start" | "end"; dark?: boolean }>(), { align: "center" });

const { mine, other } = desktopBuilds(useDesktopPlatform().platform);

const BUTTON = "h-[round(3.25rem,2px)] px-6 text-[1.0625rem]";
</script>

<template>
  <div class="flex flex-col" :class="{ center: 'items-center', start: 'items-start', end: 'items-end text-right max-lg:items-start max-lg:text-left' }[align]">
    <div class="grid grid-cols-2 gap-2 max-lg:grid-cols-1">
      <LandingBuildLink :build="mine" class="bg-blue-500 max-lg:hidden" :class="BUTTON" />
      <LandingBuildLink :build="other" class="max-lg:hidden" :class="[BUTTON, dark ? 'border-white/28 bg-transparent shadow-none before:bg-white/10' : 'landing-button-line']" />
      <NuxtLink to="/login" class="button bg-blue-500 lg:hidden" :class="BUTTON">Tarayıcıda açın</NuxtLink>
    </div>
    <p class="mt-[round(1rem,2px)] text-[0.875rem] leading-[round(1.25rem,2px)] tracking-[-0.004em] text-balance" :class="dark ? 'text-white/60' : 'text-black/60'">
      <span class="max-lg:hidden">
        14 gün ücretsiz · {{ mine.note }} · {{ mine.size }} ·
        <NuxtLink to="/login" class="landing-link" :class="{ 'text-white decoration-white/40': dark }">Tarayıcıda açın</NuxtLink>
      </span>
      <span class="lg:hidden">14 gün ücretsiz. Masaüstü uygulaması Mac ve Windows için.</span>
    </p>
  </div>
</template>
