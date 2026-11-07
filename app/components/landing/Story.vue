<script setup lang="ts">
// One ticket's timeline, on the landing and the Talep yönetimi page. Up to `shown` its entries stand out, and from `fresh` the newest of them are lit.
const { status, shown = LANDING_STORY.length, fresh = LANDING_STORY.length } = defineProps<{ status: TicketStatus; shown?: number; fresh?: number }>();
</script>

<template>
  <div class="story mx-auto w-[calc(100%-round(5rem,2px))] max-w-[50rem] text-[0.8125rem] leading-[1.125rem] text-black max-lg:w-[calc(100%-round(2.5rem,2px))]">
    <div class="mb-5 ml-14 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 max-lg:ml-0">
      <b class="text-xl leading-[1.625rem] font-semibold tracking-[-0.016em]">Depo için telefon alımı <em class="font-medium text-black/35 not-italic">#1041</em></b>
      <TicketsDetailsStatus :ticket="{ status }" class="pl-0!" />
    </div>
    <div class="relative min-w-0 before:absolute before:inset-y-0 before:left-5 before:w-px before:bg-black/10 max-lg:before:hidden">
      <div
        v-for="(entry, i) in LANDING_STORY"
        :key="i"
        class="relative transition-opacity duration-220 not-first:mt-3 motion-reduce:transition-none"
        :class="[i >= shown && 'opacity-28', i >= fresh && i < shown && 'fresh']">
        <LandingDemoEntry :entry="entry" />
      </div>
    </div>
  </div>
</template>
