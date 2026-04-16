<script setup lang="ts">
defineProps<{
  userCount: number;
}>();
</script>

<template>
  <article class="bg-desert-storm-50 rounded-xl border border-black/10 px-4 py-3">
    <div class="flex items-center justify-between gap-4">
      <div class="flex flex-col gap-1">
        <p class="font-medium">Skarp Free</p>
        <p class="text-black/45">5 kullanıcıya kadar ücretsiz</p>
      </div>

      <p class="flex flex-col gap-1 text-right">
        <span class="text-black/50">Kullanıcı</span>
        <span class="text-lg">{{ userCount }}</span>
      </p>
    </div>
  </article>
</template>
