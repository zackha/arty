<script setup lang="ts">
const { state } = useLandingDemo();

const COST = [
  { item: "Mağaza dekorasyonu", who: "Selin", amount: "420.000 TL" },
  { item: "Raf ve mobilya", who: "Burak", amount: "185.000 TL" },
  { item: "İlk sezon stok", who: "Elif", amount: "640.000 TL", on: true },
  { item: "Tabela ve vitrin", who: "Burak", amount: "74.500 TL" },
  { item: "Açılış etkinliği", who: "Zeynep", amount: "38.000 TL" },
];
const CELLS = [
  { title: "Mesajlar", text: "Birebir ve grup sohbetleri, ekibinizle aynı yerde." },
  { title: "Görüşme ve ekran paylaşımı", text: "Birebir görüşün, ekranınızı açın, tabloyu birlikte inceleyin." },
  { title: "Notlar", text: "Aklınıza geleni yazın, size özel kalsın. Ekip işleri ayrı, kişisel düzeniniz ayrı." },
];
const CELL = "px-3.5 py-1.5 whitespace-nowrap";
</script>

<template>
  <LandingSection id="konus" off class="max-lg:[--g:round(1rem,1px)]">
    <LandingHeading
      :labels="['Mesaj', 'Görüşme']"
      first="Konuşmak için başka"
      second="uygulama açmayın"
      lead="Mesajlaşma, görüntülü görüşme ve ekran paylaşımı aynı pencerede. Konuşma bitince iş kaldığı yerden devam eder."
      figure="pair" />
    <!-- The stage is 22 x 12 squares, the call window 15 x 10 -->
    <div class="landing-panel">
      <div class="relative overflow-hidden bg-desert-storm-100 p-(--g)">
        <div
          class="absolute top-[calc(var(--g)*2)] left-(--g) z-3 w-[calc(var(--g)*6)] rounded-2xl bg-white px-2 pb-2.5 text-[0.8125rem] leading-[1.125rem] shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_30px_60px_-20px_rgb(0_0_0/0.4)] max-[1100px]:hidden"
          aria-hidden="true">
          <b class="block px-3 pt-4 pb-2 text-xl leading-[1.625rem] font-bold tracking-[-0.01em]">Mesajlar</b>
          <LandingDemoChat v-for="(chat, i) in state.chats" :key="chat.with" :chat="chat" :active="i === 0" />
        </div>
        <LandingScaled
          class="ml-[calc(var(--g)*5)] rounded-xl bg-desert-storm-50 shadow-[0_0_0_1px_rgb(0_0_0/0.1),0_30px_60px_-28px_rgb(0_0_0/0.3)] max-[1100px]:ml-0"
          :size="[56.25, 37.5]"
          :compact-size="[40, 32.5]"
          role="img"
          aria-label="Görüşme sırasında ekran paylaşımı örneği">
          <LandingDemoConversation :messages="LANDING_CALL_MESSAGES" class="absolute inset-0 text-[0.8125rem] leading-[1.125rem]" />
          <div class="absolute inset-x-0 top-4 z-2 flex justify-center gap-2">
            <div class="call-glass flex h-10 items-center gap-2 pr-4 pl-1.5 text-[0.8125rem] font-semibold whitespace-nowrap">
              <LandingDemoAvatar person="selin" :size="28" />
              Selin Aydın
              <UiSystemIcon name="microphone.fill" weight="medium" class="size-3.25 text-emerald-400" />
              <span class="font-normal text-white/60 tabular-nums">02:14</span>
            </div>
            <span class="call-glass call-button cursor-default bg-white text-black hover:bg-white"><UiSystemIcon name="microphone.fill" weight="medium" class="size-4.25" /></span>
            <span class="call-glass call-button cursor-default"><UiSystemIcon name="video.slash.fill" weight="medium" class="size-4.25" /></span>
            <span class="call-glass call-button cursor-default bg-white text-black hover:bg-white"><UiSystemIcon name="tv.fill" weight="medium" class="size-4.25" /></span>
            <span class="call-pill cursor-default bg-[#e93232]">Bitir</span>
          </div>
          <div
            class="absolute top-18 left-1/2 z-2 w-155 -translate-x-1/2 overflow-hidden rounded-2xl bg-white text-xs leading-[1.0625rem] text-zinc-900 shadow-[0_25px_50px_-12px_rgb(0_0_0/0.5),0_0_0_1px_rgb(0_0_0/0.2)] in-[.compact]:top-17 in-[.compact]:w-140">
            <div class="flex h-8 items-center bg-[#107c41] px-3.5 font-semibold text-white">Açılış bütçesi.xlsx</div>
            <table class="w-full border-collapse tabular-nums [&_td:last-child]:text-right [&_th:last-child]:text-right">
              <thead>
                <tr class="border-b border-zinc-200 bg-zinc-100 text-left text-zinc-600">
                  <th v-for="title in ['Kalem', 'Sorumlu', 'Tutar']" :key="title" :class="CELL" class="font-semibold">{{ title }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in COST" :key="row.item" class="border-b border-zinc-200" :class="{ 'bg-blue-100': row.on }">
                  <td :class="CELL">{{ row.item }}</td>
                  <td :class="CELL">{{ row.who }}</td>
                  <td :class="CELL">{{ row.amount }}</td>
                </tr>
              </tbody>
              <tfoot class="font-semibold">
                <tr>
                  <td :class="CELL">Toplam</td>
                  <td :class="CELL" />
                  <td :class="CELL">1.357.500 TL</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </LandingScaled>
      </div>
      <div class="grid grid-cols-3 shadow-rule-top max-lg:grid-cols-1">
        <div
          v-for="cell in CELLS"
          :key="cell.title"
          class="p-[round(2rem,2px)] not-first:shadow-rule-left max-lg:px-[round(1.5rem,2px)] max-lg:py-[round(1.25rem,2px)] max-lg:not-first:shadow-rule-top">
          <h3 class="landing-subtitle">{{ cell.title }}</h3>
          <p class="landing-text text-black/60">{{ cell.text }}</p>
        </div>
      </div>
    </div>
  </LandingSection>
</template>
