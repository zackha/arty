<script setup lang="ts">
defineProps<{ fixed?: boolean }>();
</script>

<template>
  <div
    class="pointer-events-none inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-white/90 backdrop-blur-xs"
    :class="fixed ? 'fixed' : 'absolute'">
    <div class="absolute inset-3 rounded-2xl border-2 border-dashed border-black/20" />
    <div class="flex size-16 items-center justify-center rounded-full bg-white shadow-md">
      <UIcon name="i-akar-icons-cloud-upload" class="size-8 text-black/70" />
    </div>
    <p class="text-sm font-semibold text-black">Dosyaları buraya bırak</p>
    <p class="text-xs text-black/60">Maksimum dosya boyutu 1MB</p>
  </div>
</template>
