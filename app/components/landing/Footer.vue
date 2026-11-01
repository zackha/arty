<template>
  <!-- The login panel's night, 15 squares tall: the line sits on row 9, the nav columns on the squares, the diamond's right tip on the page's edge -->
  <footer class="from-night-from to-night-to relative mx-3 mb-3 overflow-hidden rounded-2xl bg-linear-to-b text-white max-lg:mx-2 max-lg:mb-2 max-lg:[--g:24px]">
    <div class="landing-wrap relative flex min-h-[calc(var(--g)*15)] flex-col max-lg:min-h-0">
      <UiBrandField class="absolute -top-[calc(var(--g)*7)] -right-[calc(var(--g)*8)] w-[calc(var(--g)*23)] max-lg:-top-[calc(var(--g)*8)]" />
      <div class="relative min-h-[calc(var(--g)*9)] pt-[round(6rem,2px)] max-lg:min-h-0 max-lg:pt-50 max-lg:pb-[round(4rem,2px)]">
        <h2 class="text-[5.25rem] leading-[round(5.5rem,2px)] tracking-[-0.036em] whitespace-nowrap max-lg:text-[2.875rem] max-lg:leading-[round(3.125rem,2px)]">
          <span class="text-white/58">Daha az araç.</span><br />Hepsi tek yerde<span class="landing-stop">.</span>
        </h2>
        <p class="landing-lead mt-[round(1.5rem,2px)] text-white/70">Arty’yi indirin, ekibinizi çağırın, ilk talebi bugün açın.</p>
        <LandingDownload align="start" dark class="mt-[round(2rem,2px)]" />
      </div>
      <div
        class="relative grid grid-cols-[8fr_repeat(4,3.5fr)] pt-[round(2.5rem,2px)] text-[0.9375rem] tracking-[-0.006em] shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] max-lg:grid-cols-2 max-lg:gap-x-6 max-lg:gap-y-[round(2.5rem,2px)]">
        <LandingBrand dark class="self-start max-lg:col-span-full" />
        <nav v-for="group in LANDING_FOOTER_NAV" :key="group.title" :aria-label="group.title" class="flex flex-col items-start leading-[round(1.75rem,2px)]">
          <h3 class="mb-[round(0.75rem,2px)] text-[0.875rem] text-white/60">{{ group.title }}</h3>
          <LandingFooterLink v-for="link in group.links" :key="link.label" :link="link" class="text-white/82 hover:text-white" />
        </nav>
      </div>
      <div
        class="relative mt-auto flex justify-between gap-6 pb-(--g) text-[0.875rem] leading-[round(1.25rem,2px)] tracking-[-0.004em] text-white/60 max-lg:mt-[round(3rem,2px)] max-lg:flex-col max-lg:gap-2 max-lg:pb-[round(2rem,2px)]">
        <NuxtLink :to="LANDING_VERSE.to" target="_blank" class="hover:text-white">{{ LANDING_VERSE.label }}</NuxtLink>
        <span>© {{ new Date().getFullYear() }} Arty</span>
      </div>
    </div>
  </footer>
</template>
