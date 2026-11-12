<script setup lang="ts">
const emit = defineEmits<{ (e: "upgrade"): void }>();

const proFeatures = [
  "Ücretsiz plandaki tüm özellikler",
  "Sınırsız talep oluştur",
  "Ekibinle mesajlaş, grup mesajları oluştur",
  "Sınırsız dosya ekleri",
  "Öncelikli destek",
  "Yeni özelliklere erken erişim",
];
</script>

<template>
  <article class="rounded-xl border border-black/10 bg-desert-storm-50 p-4">
    <header class="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
      <div class="space-y-1">
        <p class="font-medium">Arty PRO planına geç</p>
        <p class="text-black/45">{{ formatUsd(PLAN_PRICE.yearly) }}'dan başlayan fiyatlarla, kullanıcı/ay</p>
      </div>

      <button type="button" class="premium-button cursor-pointer rounded-full px-4 py-2 font-semibold text-white" @click="emit('upgrade')">
        <p>Şimdi yükselt</p>
      </button>
    </header>

    <div class="my-4 h-px bg-black/10" />

    <ul class="space-y-2 text-black/80">
      <li v-for="feature in proFeatures" :key="feature" class="flex items-center gap-2">
        <UIcon name="i-akar-icons-check-box-fill" class="size-4 shrink-0 text-blue-500" />
        <span>{{ feature }}</span>
      </li>
    </ul>
  </article>
</template>

<style scoped>
.premium-button {
  box-shadow:
    0 0 0 var(--button-outline, 0) var(--button-outline-color, #5c89de4d),
    inset 0 -1px 1px 0 var(--button-inner-shadow, rgba(38, 38, 44, 0.15)),
    inset 0 var(--button-shine-y, 1px) 0 0 var(--button-shine, hsla(0, 0%, 100%, 0.25)),
    0 1px 2px 0 var(--button-shadow, rgba(38, 38, 44, 0.25));
  background-color: var(--button-background, #0069fe);
  transform: scale(var(--button-scale, 1));
  transition-duration: 0.2s;
  transition-property: color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}

.premium-button:hover {
  --button-shadow: rgba(38, 38, 44, 0.5);
  --button-background: #3d8cfc;
}

.premium-button:active {
  --button-outline: 3px;
  --button-scale: 0.975;
}
</style>
