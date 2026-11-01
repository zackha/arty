<script setup lang="ts">
defineProps<{ off?: boolean }>();
</script>

<template>
  <section class="relative py-[round(6rem,2px)] max-lg:py-[round(4.5rem,2px)]" :class="{ 'bg-desert-storm-50': off }">
    <LandingCorners :muted="off" />
    <div class="landing-wrap"><slot /></div>
  </section>
</template>
