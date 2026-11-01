<script setup lang="ts">
const STEPS = [
  { title: "Uygulamayı indirin", text: "Mac ya da Windows’a kurun, e‑postanızla giriş yapın." },
  { title: "Çalışma alanınızı oluşturun", text: "Organizasyon adınızı ve kendi adınızı yazın." },
  { title: "Ekibinizi davet edin", text: "E‑posta adreslerini ekleyin, rollerini seçin. İsterseniz sonraya bırakın." },
  { title: "İlk talebi açın", text: "Mail yazar gibi yazın, dosyanızı ekleyin, sorumlusunu seçin." },
];
</script>

<template>
  <LandingSection id="basla">
    <LandingHeading first="Danışman yok," second="bekleme yok" lead="Kurulum ekibine ya da uzun bir eğitime gerek yok. Arty’yi bugün indirin, bugün kullanmaya başlayın.">
      <LandingDownload align="end" class="justify-self-end max-lg:justify-self-start" />
    </LandingHeading>
    <ol class="landing-cells grid-cols-4 max-lg:grid-cols-1">
      <li v-for="(step, i) in STEPS" :key="step.title" class="p-[round(2rem,2px)] max-lg:px-[round(1.5rem,2px)] max-lg:py-[round(1.25rem,2px)]">
        <span class="mb-[round(1.25rem,2px)] block text-[0.8125rem] leading-[round(1.25rem,2px)] text-black/55 tabular-nums max-lg:mb-[round(0.5rem,2px)]">{{ i + 1 }}</span>
        <h3 class="landing-subtitle">{{ step.title }}</h3>
        <p class="landing-text text-black/60">{{ step.text }}</p>
      </li>
    </ol>
  </LandingSection>
</template>
