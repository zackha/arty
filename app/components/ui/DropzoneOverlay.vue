<script setup lang="ts">
defineProps<{ fixed?: boolean }>();
</script>

<template>
  <div class="pointer-events-none inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-white/90 backdrop-blur-xs" :class="fixed ? 'fixed' : 'absolute'">
    <div class="absolute inset-3 rounded-2xl border-2 border-dashed border-black/20" />
    <UIcon name="i-akar-icons-cloud-upload" class="size-12 text-black" />
    <div class="flex flex-col items-center gap-1">
      <p class="text-lg font-semibold text-black">Dosyaları buraya sürükle ve bırak</p>
      <p class="font-medium text-black/40">Maksimum dosya boyutu 1MB</p>
    </div>
  </div>
</template>
