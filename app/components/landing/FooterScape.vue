<template>
  <!-- Small type steps back; the landscape below carries the character -->
  <footer class="bg-desert-storm-50">
    <div class="landing-wrap">
      <div class="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 pt-[round(5rem,2px)] max-lg:grid-cols-1 max-lg:gap-[round(2.5rem,2px)] max-lg:pt-[round(3.5rem,2px)]">
        <div class="flex flex-col items-start justify-between gap-[round(2rem,2px)]">
          <LandingBrand />
          <p class="text-[1.75rem] leading-[round(2.125rem,2px)] tracking-[-0.024em]"><span class="text-black/42">Daha az araç.</span><br />Hepsi tek yerde.</p>
        </div>
        <div class="grid grid-cols-4 gap-x-4 gap-y-[round(2rem,2px)] text-[0.875rem] leading-[round(1.75rem,2px)] tracking-[-0.004em] max-lg:grid-cols-2">
          <nav v-for="group in LANDING_FOOTER_NAV" :key="group.title" :aria-label="group.title">
            <h3 class="mb-[round(0.5rem,2px)] text-xs leading-[round(1.75rem,2px)] tracking-[0.06em] text-black/60 uppercase">{{ group.title }}</h3>
            <LandingFooterLink v-for="link in group.links" :key="link.label" :link="link" class="block whitespace-nowrap text-black/72 hover:text-zinc-900" />
          </nav>
        </div>
      </div>
      <div
        class="mt-[round(4rem,2px)] flex flex-wrap justify-between gap-x-6 gap-y-1 text-xs leading-[round(1.25rem,2px)] tracking-[0.01em] text-black/62 max-lg:mt-[round(3rem,2px)] [&_a:hover]:text-zinc-900">
        <p class="flex gap-6">
          <span>© {{ new Date().getFullYear() }} Arty</span>
          <a href="mailto:destek@arty.so">destek@arty.so</a>
        </p>
        <NuxtLink :to="LANDING_VERSE.to" target="_blank">{{ LANDING_VERSE.label }}</NuxtLink>
      </div>
    </div>
    <UiBrandScape class="mt-[round(2.5rem,2px)] h-[round(26rem,4px)] max-lg:mt-[round(1.5rem,2px)] max-lg:h-[round(16rem,3px)]" />
  </footer>
</template>
