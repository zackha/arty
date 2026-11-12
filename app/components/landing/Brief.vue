<script setup lang="ts">
const PARTS = [
  { title: "Sizden bekleniyor", text: "Onaylamanız, yanıtlamanız ya da kapatmanız gereken işler. Yapay zeka okur ve özetler, siz onaylamadan hiçbir şey yapmaz." },
  { title: "Takılan işler", text: "Başkasında bekleyen ve uzun süredir ses çıkmayan talepler. Tek tıkla hatırlatın." },
  {
    title: "Takvim",
    text: "Yaklaşan ödemeler ve son tarihler, talepten okunarak tek listede toplanır. Sizi bekleyen bir iş varsa özet hafta içi her sabah e‑posta olarak da gelir.",
  },
];
const part = ref(0);
</script>

<template>
  <LandingSection id="ozet">
    <LandingHeading
      :labels="['Günlük özet']"
      first="Sabah ilk bakacağınız"
      second="şey belli"
      lead="Açık talepler sizin için okunur. Bugün sizden ne beklendiği, kimde ne takıldığı ve hangi ödemenin yaklaştığı tek ekranda görünür."
      figure="rings" />
    <!-- Card and list stand as tall as each other; the list is three equal rows -->
    <div class="grid grid-cols-[minmax(0,38fr)_minmax(0,25fr)] gap-[round(3.75rem,2px)] max-lg:grid-cols-1 max-lg:gap-[round(2rem,2px)]">
      <!-- The brief's rows are plain rem; the height rounds here so the next sections still start on a pixel -->
      <div role="tabpanel" :aria-label="PARTS[part]!.title" class="brief relative min-h-[round(42rem,2px)] overflow-hidden rounded-[1.75rem] bg-(--brief-bg) max-lg:min-h-0">
        <span class="brief-glow max-lg:before:scale-[30]" />
        <div class="relative p-[round(2.5rem,2px)] max-lg:px-4 max-lg:pt-7 max-lg:pb-5"><LandingBriefCard :highlight="part" /></div>
      </div>
      <div class="grid auto-rows-fr shadow-rule-bottom max-lg:auto-rows-auto" role="tablist" aria-orientation="vertical" aria-label="Özet bölümleri" @keydown="moveLandingTab">
        <button
          v-for="(item, i) in PARTS"
          :key="item.title"
          type="button"
          role="tab"
          :aria-selected="i === part"
          :tabindex="i === part ? 0 : -1"
          class="flex w-full cursor-pointer flex-col justify-center py-[round(1.5rem,2px)] text-left text-black/60 shadow-rule-top hover:text-zinc-900 aria-selected:text-zinc-900 aria-selected:shadow-[inset_0_2px_0_var(--color-blue-500)]"
          @click="part = i">
          <span class="landing-subtitle">{{ item.title }}</span>
          <span class="landing-text" :class="{ 'text-black/65': i === part }">{{ item.text }}</span>
        </button>
      </div>
    </div>
  </LandingSection>
</template>
