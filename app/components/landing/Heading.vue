<script setup lang="ts">
// A section's opening: labels, two-line title, text, and on the right the section's figure or action.
defineProps<{ labels?: string[]; first: string; second: string; lead: string; figure?: "line" | "pair" | "rings" }>();
</script>

<template>
  <div class="mb-[round(3rem,2px)] grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] items-end gap-8 max-lg:mb-[round(2rem,2px)] max-lg:grid-cols-1">
    <div>
      <p v-if="labels" class="mb-[round(1.25rem,2px)] flex items-center gap-2 text-[0.8125rem] leading-[round(1.25rem,2px)] tracking-[0.04em] uppercase">
        <template v-for="(label, i) in labels" :key="label">
          <span class="size-[round(0.5rem,2px)]" :class="i ? 'ml-[round(1rem,2px)] bg-[#0d79d0]' : 'bg-blue-500'" />{{ label }}
        </template>
      </p>
      <h2 class="landing-title">{{ first }} <br />{{ second }}<span class="landing-stop">.</span></h2>
      <p class="landing-lead mt-[round(1.5rem,2px)] max-w-[33em]">{{ lead }}</p>
    </div>
    <LandingFigure v-if="figure" :kind="figure" class="size-[238px] justify-self-end max-lg:hidden" />
    <slot />
  </div>
</template>
