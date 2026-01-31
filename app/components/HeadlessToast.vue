<script setup lang="ts">
defineProps<{ title?: string; id: string }>();
</script>

<template>
  <div class="p-4 rounded-xl relative inline-flex box-border bg-white shadow-lg w-fit items-center justify-center">
    <span class="pr-4 pl-1 text-4xl mt-2">🎉</span>
    <div class="flex flex-col space-y-1.5">
      <p class="font-semibold">Talep başarıyla oluşturuldu</p>
      <p>{{ title }}</p>
      <NuxtLink :to="`/ticket/${id}`" class="text-blue-600/80 hover:text-blue-600 transition font-semibold inline-flex items-center gap-1 group" @click="$emit('closeToast')">
        <span class="mt-0.5">Talebi görüntüle</span>
        <UIcon name="i-akar-icons-arrow-right" class="size-3.5 inline-block transition-transform duration-200 group-hover:translate-x-1" />
      </NuxtLink>
    </div>
    <UIcon name="i-akar-icons-x-small" @click="$emit('closeToast')" class="size-4 text-black/40 hover:text-black transition absolute top-0 right-0 cursor-pointer m-2" />
  </div>
</template>
