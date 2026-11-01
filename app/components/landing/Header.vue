<script setup lang="ts">
const { mine } = desktopBuilds(useDesktopPlatform().platform);

const LINKS = [
  { id: "talep", label: "Talepler" },
  { id: "ozet", label: "Günlük özet" },
  { id: "konus", label: "Mesaj ve görüşme" },
  { id: "fiyat", label: "Fiyatlandırma" },
];
const PILL = "flex h-[round(2.5rem,2px)] items-center rounded-full px-3 text-[0.9375rem] tracking-[-0.008em] hover:bg-black/6";

const stuck = ref(false);
const current = ref("");

const onScroll = () => {
  stuck.value = scrollY > 0;
  // The section under a line a little below the header
  const line = 184;
  current.value =
    LINKS.find(({ id }) => {
      const box = document.getElementById(id)?.getBoundingClientRect();
      return box && box.top <= line && box.bottom > line;
    })?.id ?? "";
};
onMounted(() => {
  onScroll();
  addEventListener("scroll", onScroll, { passive: true });
});
onBeforeUnmount(() => removeEventListener("scroll", onScroll));
</script>

<template>
  <header class="landing-header sticky top-0 isolate z-40" :class="{ 'shadow-[0_0.5px_0_rgb(0_0_0/0.1)]': stuck }">
    <div class="landing-wrap flex h-[round(4rem,2px)] items-center max-lg:h-[round(3.75rem,2px)]">
      <LandingBrand />
      <nav aria-label="Sayfa" class="ml-8 flex gap-0.5 max-lg:hidden">
        <NuxtLink
          v-for="link in LINKS"
          :key="link.id"
          :to="`/#${link.id}`"
          :aria-current="current === link.id ? 'true' : undefined"
          :class="PILL"
          class="aria-[current=true]:bg-black/6"
          >{{ link.label }}</NuxtLink
        >
      </nav>
      <div class="ml-auto flex items-center gap-2">
        <NuxtLink to="/login" :class="PILL" class="max-lg:hidden">Giriş yap</NuxtLink>
        <NuxtLink to="/login" class="button h-[round(2.5rem,2px)] bg-blue-500 px-5 text-[0.9375rem] lg:hidden">Tarayıcıda açın</NuxtLink>
        <LandingBuildLink :build="mine" class="h-[round(2.5rem,2px)] gap-2 bg-blue-500 px-5 text-[0.9375rem] max-lg:hidden" />
      </div>
    </div>
  </header>
</template>
