<script setup lang="ts">
const userAgent = process.server ? (useRequestHeaders(["user-agent"])["user-agent"] ?? "") : navigator.userAgent;

const runtimeLabel = !/\bElectron\/\d+/i.test(userAgent) ? "Skarp Web" : /\bMacintosh\b|\bMac OS X\b/i.test(userAgent) ? "Skarp for Mac" : "Skarp for Desktop";
</script>

<template>
  <div class="bg-desert-storm-50 flex h-full flex-col items-center justify-between px-6 py-10 text-center">
    <div />

    <div class="flex flex-col items-center">
      <img src="/eye.png" alt="Skarp" class="size-40 rounded-full object-cover" />

      <p class="mt-4 text-4xl font-light">{{ runtimeLabel }}</p>
      <p class="mt-4 text-black/70">Talepleri yönetin, öncelikleri belirleyin, ekip akışını düzenleyin.</p>
    </div>

    <div class="flex items-center gap-2 text-black/50">
      <UiSystemIcon name="lock" weight="medium" class="size-5" />
      <p>Talepleriniz, ekip içinde güvenli şekilde görüntülenir.</p>
    </div>
  </div>
</template>
