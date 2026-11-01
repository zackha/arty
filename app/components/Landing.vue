<script setup lang="ts">
useSeoMeta({
  title: "Arty - Ekibinizin bütün işi tek uygulamada",
  description: "Talepleri açın, onay alın, mesajlaşın, görüşün. Mac ve Windows için masaüstü uygulamasıyla hepsi tek pencerede.",
});
// lang makes uppercase labels Turkish: BENİM, not BENIM. Below laptops the page leaves the app's width-scaled rem.
useHead({ htmlAttrs: { lang: "tr", class: "scroll-smooth scroll-pt-[round(4rem,2px)] motion-reduce:scroll-auto max-lg:text-[100%]" } });
</script>

<template>
  <div class="flow-root overflow-x-clip bg-white text-base text-zinc-900 [--g:round(3.75rem,1px)]">
    <LandingHeader />
    <main id="top">
      <LandingHero />
      <LandingShowcase />
      <LandingTools />
      <LandingTickets />
      <LandingBrief />
      <LandingTalk />
      <LandingStart />
      <LandingPricing />
      <LandingFaq />
    </main>
    <LandingFooter />
  </div>
</template>
