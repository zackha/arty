<script setup lang="ts">
const props = defineProps<{ first: string; second: string; updated: string; sections: [title: string, body: string][] }>();

const MAIL = "destek@arty.so";
const index = computed(() => props.sections.map(([title], i) => ({ id: `madde-${i + 1}`, label: title })));
</script>

<template>
  <LandingDoc label="Yasal" :first="first" :second="second" :index="index">
    <template #lead>Son güncelleme: {{ updated }}</template>
    <div class="landing-entries">
      <article v-for="([title, body], i) in sections" :id="index[i]!.id" :key="title" class="landing-entry last:pb-0">
        <span class="text-[0.9375rem] leading-[round(2rem,2px)] text-[#0d79d0] tabular-nums">{{ i + 1 }}</span>
        <div>
          <h2 class="landing-entry-title">{{ title }}</h2>
          <p class="mt-[round(0.5rem,2px)] max-w-[42rem] text-[1.0625rem] leading-[round(1.75rem,2px)] tracking-[-0.008em] text-pretty text-black/68">
            <template v-for="(part, j) in body.split(new RegExp(`(${MAIL})`))" :key="j">
              <a v-if="part === MAIL" :href="`mailto:${MAIL}`" class="landing-link">{{ MAIL }}</a>
              <template v-else>{{ part }}</template>
            </template>
          </p>
        </div>
      </article>
    </div>
  </LandingDoc>
</template>
