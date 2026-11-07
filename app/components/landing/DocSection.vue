<script setup lang="ts">
// A titled section of a LandingDoc page, its square level with the title's first line
defineProps<{ title: string }>();
</script>

<template>
  <section class="landing-entry last:pb-0">
    <span class="landing-mark mt-[calc((round(2rem,2px)-round(0.5rem,2px))/2)]" />
    <div>
      <h2 class="landing-entry-title">{{ title }}</h2>
      <slot />
    </div>
  </section>
</template>
