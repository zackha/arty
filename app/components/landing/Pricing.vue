<script setup lang="ts">
const MODULES = [
  { icon: "archivebox", label: "Talepler" },
  { icon: "ellipsis.bubble", label: "Mesajlar" },
  { icon: "video.fill", label: "Görüşme" },
  { icon: "sparkles.2", label: "Günlük özet" },
  { icon: "bookmark", label: "Notlar" },
];
const PLANS = [
  {
    name: "Pro",
    about: "Ekibinizin günlük işi için ihtiyacınız olan her şey.",
    includes: "Hepsi dahil:",
    features: ["Birebir ve grup sohbetleri", "Görüntülü görüşme ve ekran paylaşımı", "Dosya ekleri", "E‑posta ve masaüstü bildirimleri", "Mac ve Windows uygulaması"],
  },
  {
    name: "Enterprise",
    about: "Kurulum, güvenlik ve destekte daha fazlası.",
    includes: "Pro’daki her şey, artı:",
    features: ["Atanmış hesap yöneticisi", "Kurulum ve veri geçiş yardımı", "Öncelikli teknik destek", "Yazılı SLA garantisi"],
  },
];
const yearly = ref(true);
const money = (value: number) => `$${value.toFixed(2)}`;
const SMALL = "text-[0.9375rem] leading-[round(1.375rem,2px)] tracking-[-0.006em]";
const BAND = "min-h-[round(3.5rem,2px)] bg-[#f1efeb]";
</script>

<template>
  <LandingSection id="fiyat" off>
    <div class="mb-[round(3rem,2px)] text-center max-lg:mb-[round(2rem,2px)]">
      <h2 class="landing-title">Ekibiniz kadar ödeyin<span class="landing-stop">.</span></h2>
      <p class="landing-lead mt-[round(1rem,2px)] text-balance">
        Fiyat kullanıcı başına, KDV dahil, gizli ücret yok. Yeni kullanıcı eklediğinizde yalnızca dönemin kalan günleri faturalanır.
      </p>
    </div>
    <div class="landing-panel bg-white">
      <div class="shadow-rule-bottom flex items-center justify-between gap-4 px-[round(0.75rem,2px)] max-[1100px]:justify-center" :class="BAND">
        <div class="flex items-center gap-1.5 text-[0.875rem] tracking-[-0.006em] max-[1100px]:hidden">
          <template v-for="(module, i) in MODULES" :key="module.label">
            <b v-if="i" class="font-normal text-black/40">+</b>
            <span class="flex h-[round(2rem,2px)] items-center gap-1.5 rounded-full bg-black/5 px-[round(0.75rem,2px)] whitespace-nowrap"
              ><UiSystemIcon :name="module.icon" weight="medium" class="size-[round(1rem,2px)]" />{{ module.label }}</span
            >
          </template>
        </div>
        <div class="flex shrink-0 items-center gap-3">
          <USwitch
            v-model="yearly"
            size="sm"
            label="Yıllık ödeme"
            :ui="{
              label: 'cursor-pointer text-[0.875rem] font-medium tracking-[-0.006em] text-zinc-900',
              root: 'items-center',
              container: 'my-0',
              base: 'data-[state=checked]:bg-blue-500',
            }" />
          <span
            class="rounded-full px-[round(0.625rem,2px)] text-[0.8125rem] leading-[round(1.625rem,2px)]"
            :class="yearly ? 'bg-green-700/10 text-green-700' : 'bg-black/5 text-black/55'"
            >%22 indirim</span
          >
        </div>
      </div>
      <div class="grid grid-cols-2 max-lg:grid-cols-1">
        <div
          v-for="(plan, i) in PLANS"
          :key="plan.name"
          class="flex flex-col items-start p-[round(2.5rem,2px)] max-lg:px-[round(1.5rem,2px)] max-lg:py-[round(2rem,2px)]"
          :class="{ 'shadow-rule-left max-lg:shadow-rule-top': i }">
          <h3 class="text-2xl leading-[round(1.75rem,2px)] tracking-[-0.02em]">{{ plan.name }}</h3>
          <p class="mt-[round(0.5rem,2px)] text-black/60" :class="SMALL">{{ plan.about }}</p>
          <template v-if="i === 0">
            <div class="mt-[round(1.5rem,2px)] h-[round(2.5rem,2px)] text-[2rem] leading-[round(2.5rem,2px)] tracking-[-0.025em] tabular-nums">
              {{ money(yearly ? PLAN_PRICE.yearly : PLAN_PRICE.monthly) }} <small class="text-[0.9375rem] leading-none tracking-[-0.006em] text-black/60">kullanıcı / ay</small>
            </div>
            <p class="mt-[round(0.25rem,2px)] text-black/60" :class="SMALL">
              14 gün ücretsiz. {{ yearly ? `Sonra yılda kullanıcı başına ${money(PLAN_PRICE.yearly * 12)}.` : "Sonra her ay ödenir." }}
            </p>
            <NuxtLink to="/login" class="button mt-[round(1.5rem,2px)] h-[round(2.75rem,2px)] bg-blue-500 px-5 text-[0.9375rem]">Hemen başlayın</NuxtLink>
          </template>
          <template v-else>
            <div class="mt-[round(1.5rem,2px)] h-[round(2.5rem,2px)] text-[2rem] leading-[round(2.5rem,2px)] tracking-[-0.025em]">Özel fiyat</div>
            <p class="mt-[round(0.25rem,2px)] text-black/60" :class="SMALL">Ekip yapınıza göre belirlenir.</p>
            <a href="mailto:destek@arty.so" class="button landing-button-line mt-[round(1.5rem,2px)] h-[round(2.75rem,2px)] px-5 text-[0.9375rem]">Teklif alın</a>
          </template>
          <p class="mt-[round(2rem,2px)] text-black/60" :class="SMALL">{{ plan.includes }}</p>
          <ul class="mt-[round(1rem,2px)] flex w-full flex-col gap-[round(0.75rem,2px)]" :class="SMALL">
            <li
              v-for="item in plan.features"
              :key="item"
              class="relative pl-[round(1rem,2px)] before:absolute before:top-[calc((round(1.375rem,2px)-4px)/2)] before:left-0 before:size-1 before:bg-black/35">
              {{ item }}
            </li>
          </ul>
        </div>
      </div>
      <p
        class="shadow-rule-top flex flex-wrap items-center justify-center gap-x-[0.3em] px-4 text-[0.9375rem] tracking-[-0.006em] text-black/60 max-lg:py-3 max-lg:text-center"
        :class="BAND">
        <b class="font-medium text-zinc-900">Karar vermeden önce sorunuz mu var?</b> Bize yazın:
        <a href="mailto:destek@arty.so" class="landing-link">destek@arty.so</a>
      </p>
    </div>
  </LandingSection>
</template>
