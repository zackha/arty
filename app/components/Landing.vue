<script setup lang="ts">
useSeoMeta({
  title: "Arty - Ekibinizin bütün işi tek uygulamada",
  description: "Talepleri açın, onay alın, mesajlaşın, görüşün. Mac ve Windows için masaüstü uygulamasıyla hepsi tek pencerede.",
});
</script>

<template>
  <LandingPage>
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
  </LandingPage>
</template>
