<script setup lang="ts">
const STEPS = [
  {
    title: "Herkes açabilir, tek kişi sorumlu",
    text: "Mail yazar gibi yazın, dosyanızı ekleyin. Atandığı an sorumlusunun haberi olur, herkes de işin kimde olduğunu görür.",
    shown: 2,
    fresh: 0,
    status: "open",
  },
  { title: "Konuşma işin içinde", text: "Birini etiketleyin, kararı alın. Sonradan gelen de ne konuşulduğunu baştan okuyabilir.", shown: 3, fresh: 2, status: "in_progress" },
  { title: "Karar kayıtta, iş kaybolmaz", text: "Kim ne zaman onayladı, sonradan aranmaz. Kapanan iş de numarasıyla bulunur.", shown: 5, fresh: 3, status: "resolved" },
] as const;

const step = ref(0);
const current = computed(() => STEPS[step.value]!);
const still = ref(false);
const panel = ref<HTMLElement>();

// Moves on by itself while on screen, until someone picks a step or is reading it
let timer: ReturnType<typeof setInterval> | undefined;
const pick = (index: number) => {
  step.value = index;
  still.value = true;
  clearInterval(timer);
};
onMounted(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    still.value = true;
    return;
  }
  timer = setInterval(() => {
    const box = panel.value!.getBoundingClientRect();
    if (box.top < innerHeight && box.bottom > 0 && !document.hidden && !panel.value!.matches(":hover, :focus-within")) step.value = (step.value + 1) % STEPS.length;
  }, 7000);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <LandingSection id="talep" off>
    <LandingHeading
      :labels="['Talepler']"
      first="Her iş kayıtlı,"
      second="her sorumluluk net"
      lead="Mail zincirinde, WhatsApp grubunda ya da birinin aklında kalmaz. Söylenen her şey, verilen her karar ve eklenen her dosya aynı talebin altında birikir."
      figure="line" />
    <!-- The steps beside one ticket's timeline; the selected step opens into the stage -->
    <div ref="panel" class="landing-panel grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] bg-desert-storm-100 max-lg:grid-cols-1">
      <div class="grid auto-rows-fr max-lg:order-2" role="tablist" aria-label="Talebin adımları" @keydown="moveLandingTab">
        <button
          v-for="(item, i) in STEPS"
          :key="item.title"
          type="button"
          role="tab"
          :aria-selected="i === step"
          :tabindex="i === step ? 0 : -1"
          class="relative flex cursor-pointer flex-col justify-center bg-desert-storm-50 px-[round(2rem,2px)] py-[round(1.5rem,2px)] text-left text-black/60 not-first:shadow-rule-top hover:bg-desert-storm-100 hover:text-zinc-900 focus-visible:-outline-offset-4 aria-selected:bg-transparent aria-selected:text-zinc-900 max-lg:px-[round(1.5rem,2px)] max-lg:py-[round(1.25rem,2px)] max-lg:shadow-rule-top"
          @click="pick(i)">
          <span v-if="i === step" class="absolute inset-y-0 left-0 w-0.5 origin-top bg-blue-500" :class="{ 'animate-[landing-step_7s_linear]': !still }" />
          <span class="landing-subtitle">{{ item.title }}</span>
          <span class="landing-text" :class="{ 'text-black/65': i === step }">{{ item.text }}</span>
        </button>
      </div>
      <div role="tabpanel" :aria-label="current.title" class="flex min-h-[588px] items-start py-[round(2.5rem,2px)] max-lg:min-h-0 max-lg:py-[round(1.5rem,2px)]">
        <LandingStory :status="current.status" :shown="current.shown" :fresh="current.fresh" />
      </div>
    </div>
    <p class="landing-lead mt-[round(1.5rem,2px)] text-center text-balance">
      Durumlar, onay ve sık sorulanlar tek sayfada: <NuxtLink to="/talep-yonetimi" class="landing-link">Talep yönetimi rehberini okuyun</NuxtLink>
    </p>
  </LandingSection>
</template>
