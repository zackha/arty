<script setup lang="ts">
// The daily brief with sample data, in the app's own rows and cards; shown in the window's brief pane and the Günlük özet
// section, where the part the list points at is ringed in place of the card's shadow.
const props = defineProps<{ highlight?: number }>();

const { state, toggleApproval } = useLandingDemo();

const HEADING = "mt-6 flex items-center justify-between px-5 pb-2 text-[1.0625rem] leading-[1.375rem] font-semibold text-(--brief-label)";
const BUTTON = "brief-press h-[2.125rem] shrink-0 cursor-pointer rounded-full px-4 text-[0.9375rem] font-semibold disabled:cursor-default disabled:text-(--brief-secondary)";
const GROUP = "rounded-[1.625rem] bg-white transition-shadow duration-160";
const GROUP_ON = "shadow-[0_0_0_2px_var(--color-blue-500),0_0_0_6px_rgb(43_127_255/0.15)]";
const group = (n: number) => [GROUP, props.highlight === n ? GROUP_ON : "shadow-raised"];

const STUCK = [
  { key: "kargo", title: "Kargo anlaşması yenileme", who: "Burak Demir", wait: "5 hafta", late: true },
  { key: "kira", title: "Showroom kira artışı", who: "Zeynep Arslan", wait: "3 hafta", late: false },
];
</script>

<template>
  <div class="text-[0.8125rem] leading-[1.125rem] font-medium text-(--brief-red)">Perşembe, 29 Ekim</div>
  <h3 class="mt-px text-[1.6875rem] leading-8 font-bold tracking-[-0.021em] text-balance text-(--brief-label)">
    {{ state.approved ? "Bugün sizden bekleyen bir şey kalmadı" : "Bugün sizden 1 şey bekleniyor" }}
  </h3>

  <div :class="HEADING">Sizden bekleniyor</div>
  <div :class="group(0)">
    <BriefRow title="Depo için telefon alımı" :sub="`Selin Aydın · ${state.approved ? 'onayladınız' : 'onayınızı bekliyor'}`">
      <button type="button" :class="[BUTTON, state.approved ? 'brief-glass-soft text-(--brief-label)' : 'brief-glass-tint']" @click="toggleApproval">
        {{ state.approved ? "Geri al" : "Onayla" }}
      </button>
    </BriefRow>
  </div>
  <p v-if="state.approved" class="mt-2 px-5 text-[0.8125rem] leading-[1.125rem] text-(--brief-secondary)">Talebe yorum eklendi. Bildirim: Selin, Ayşe.</p>

  <div :class="HEADING">
    Takılan işler
    <span class="text-[0.9375rem] font-normal text-(--brief-blue)">Tümü (4)</span>
  </div>
  <div :class="group(1)">
    <BriefRow v-for="(item, i) in STUCK" :key="item.key" :title="item.title" :sub="item.who" :divider="i > 0">
      <span class="shrink-0 text-[0.8125rem]" :class="item.late ? 'text-(--brief-red)' : 'text-(--brief-secondary)'">{{ item.wait }}</span>
      <button type="button" class="brief-glass-soft text-(--brief-label)" :class="BUTTON" :disabled="state.reminded[item.key]" @click="state.reminded[item.key] = true">
        {{ state.reminded[item.key] ? "Hatırlatıldı" : "Hatırlat" }}
      </button>
    </BriefRow>
  </div>

  <div :class="HEADING">Takvim</div>
  <div :class="group(2)">
    <BriefRow title="Kasadan çıkacak" sub="2 ödeme" inset>
      <template #tile><BriefDateTile month="Kas" :day="4" /></template>
      <span class="text-[0.9375rem] text-(--brief-label)">60.800 TL</span>
    </BriefRow>
    <BriefRow title="Yeni sezon numuneleri" sub="Son tarih · #1049" divider inset>
      <template #tile><BriefDateTile month="Kas" :day="12" /></template>
    </BriefRow>
  </div>
</template>
