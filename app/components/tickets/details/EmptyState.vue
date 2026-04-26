<script setup lang="ts">
const runtimeLabel = useRuntimeLabel();
</script>

<template>
  <div class="bg-desert-storm-50 flex h-full flex-col items-center justify-between px-6 py-10 text-center">
    <div />

    <div class="flex flex-col items-center">
      <img src="/logo.svg" alt="Arty" class="size-40" />

      <p class="mt-4 text-4xl font-light">{{ runtimeLabel }}</p>
      <p class="mt-4 text-black/70">Talepleri yönetin, öncelikleri belirleyin, ilerlemeyi tek yerden takip edin.</p>
    </div>

    <div class="flex items-center gap-2 text-black/50">
      <UiSystemIcon name="lock" weight="medium" class="size-5" />
      <p>Talepleriniz, ekip içinde güvenli şekilde görüntülenir.</p>
    </div>
  </div>
</template>
