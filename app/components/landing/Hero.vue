<template>
  <section class="relative overflow-hidden pt-[round(4.5rem,2px)] pb-[round(6rem,2px)] max-lg:py-[round(4rem,2px)]">
    <LandingCorners />
    <!-- In px, unlike the page's rem: 40px tiles that meet the screen's edges at every width -->
    <LandingFigure kind="lit" class="absolute top-[40px] -left-[80px] size-[280px] max-[1100px]:hidden" />
    <LandingFigure kind="lit" late class="absolute top-[200px] -right-[80px] size-[280px] max-[1100px]:hidden" />
    <div class="relative mx-auto flex max-w-[46rem] flex-col items-center px-4 text-center">
      <img
        src="/ios-icon.png"
        alt=""
        class="size-[round(7.5rem,2px)] filter-[drop-shadow(0_1px_1px_rgb(5_20_29/0.18))_drop-shadow(0_12px_16px_rgb(5_20_29/0.2))] max-lg:size-[round(5.5rem,2px)]" />
      <h1 class="mt-[round(2rem,2px)] text-[5rem] leading-[round(5.125rem,2px)] tracking-[-0.03em] max-lg:text-[2.875rem] max-lg:leading-[round(3.125rem,2px)]">
        <span class="text-black/42">Ekibinizin bütün işi</span><br />tek uygulamada<span class="landing-stop">.</span>
      </h1>
      <p class="landing-lead mt-[round(1.5rem,2px)] max-lg:text-balance lg:whitespace-nowrap">
        Talepleri açın, onay alın, mesajlaşın, görüşün.<br class="max-lg:hidden" />
        Mac ve Windows için masaüstü uygulamasıyla hepsi tek pencerede.
      </p>
      <LandingDownload class="mt-[round(2rem,2px)]" />
    </div>
  </section>
</template>
