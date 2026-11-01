<script setup lang="ts">
// A public text page: title and index held on the left, the text running on the right.
const props = defineProps<{ label: string; first: string; second: string; index: { id: string; label: string }[] }>();

const current = useLandingSection(() => props.index.map((item) => item.id));
</script>

<template>
  <LandingPage>
    <main>
      <LandingSection>
        <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-start max-lg:grid-cols-1">
          <div class="sticky top-[round(6.5rem,2px)] pr-12 max-lg:static max-lg:pr-0 max-lg:pb-[round(2.5rem,2px)]">
            <p class="landing-label"><span class="landing-mark" />{{ label }}</p>
            <h1 class="landing-title mt-[round(1.25rem,2px)]">{{ first }} <br />{{ second }}<span class="landing-stop">.</span></h1>
            <p class="landing-lead mt-[round(1rem,2px)]"><slot name="lead" /></p>
            <nav aria-label="Dizin" class="mt-[round(1.75rem,2px)] grid text-[0.9375rem] tracking-[-0.008em] text-black/62 max-lg:hidden">
              <NuxtLink
                v-for="item in index"
                :key="item.id"
                :to="`#${item.id}`"
                :aria-current="(current || index[0]?.id) === item.id ? 'true' : undefined"
                class="flex h-[round(1.875rem,2px)] items-center gap-2 before:size-[round(0.5rem,2px)] before:shrink-0 before:bg-black/16 hover:text-zinc-900 aria-[current=true]:text-zinc-900 aria-[current=true]:before:bg-blue-500">
                {{ item.label }}
              </NuxtLink>
            </nav>
            <slot name="aside" />
          </div>
          <!-- An anchor lands level with the held column -->
          <div class="[&_[id]]:scroll-mt-[round(2.5rem,2px)]"><slot /></div>
        </div>
      </LandingSection>
    </main>
    <LandingFooterScape />
  </LandingPage>
</template>
