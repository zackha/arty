<script setup lang="ts">
const { state } = useLandingDemo();

const TITLES = { tickets: "Talepler", messages: "Mesajlar", notes: "Notlar", brief: "Günlük özet" };
const NOTES = [
  { color: "#ffe3cd", text: "Pazartesi\n· Kargo fiyatlarını karşılaştır\n· Depo telefonu faturası", when: "2 saat önce" },
  { color: "#c3f0de", text: "Fuar için stand ölçülerini Zeynep’e sor.", when: "Dün" },
  { color: "#c6eff9", text: "Yeni sezon numuneleri\n12 Kasım’a kadar", when: "2 gün önce" },
];
const RAIL = [
  { pane: "tickets", label: "Talepler", icon: "archivebox", on: "archivebox.fill" },
  { pane: "messages", label: "Mesajlar", icon: "ellipsis.bubble", on: "ellipsis.bubble.fill" },
  { pane: "notes", label: "Notlar", icon: "bookmark", on: "bookmark.fill" },
] as const;
const ONLINE: { person: LandingPerson; dot: string }[] = [
  { person: "mehmet", dot: "bg-emerald-500" },
  { person: "selin", dot: "bg-emerald-500" },
  { person: "ayse", dot: "bg-orange-400" },
];
const AWAY: LandingPerson[] = ["zeynep", "burak", "elif"];
const NOTE = "flex min-h-[18.125rem] flex-col rounded-lg border border-black/10 p-4 leading-[1.375rem] shadow-[0_1px_3px_rgb(0_0_0/0.1)] in-[.compact]:min-h-50";

const go = (pane: (typeof state)["pane"]) => (state.pane = pane);
</script>

<template>
  <div class="relative h-full bg-desert-storm-50 text-[0.8125rem] leading-[1.125rem] text-black in-[.compact]:text-sm">
    <div class="absolute inset-x-0 top-0 z-2 flex h-7 items-center justify-center text-xs font-semibold text-black/50 in-[.compact]:hidden">
      <span class="absolute top-2 left-3.5 flex gap-2 *:size-3 *:rounded-full *:shadow-[inset_0_0_0_0.5px_rgb(0_0_0/0.14)]"
        ><span class="bg-[#ff5f57]" /><span class="bg-[#febc2e]" /><span class="bg-[#28c840]"
      /></span>
      {{ TITLES[state.pane] }}
    </div>
    <div class="absolute inset-[1rem_0_0] z-1 flex in-[.compact]:inset-0">
      <!-- The app's rail, in its own classes and measures (components/app/Sidebar.vue) -->
      <nav class="flex w-16 shrink-0 flex-col px-3 pt-2.5 pb-2 in-[.compact]:hidden" aria-label="Örnek uygulama menüsü">
        <div class="grid gap-1">
          <button
            v-for="item in RAIL"
            :key="item.pane"
            type="button"
            :aria-label="item.label"
            :aria-current="state.pane === item.pane ? 'page' : undefined"
            class="rail-button nth-2:mb-1"
            @click="go(item.pane)">
            <UiSystemIcon :name="state.pane === item.pane ? item.on : item.icon" weight="semibold" class="size-6" />
            <UiCountBadge v-if="item.pane === 'messages'" :count="state.pane === 'messages' ? 0 : 1" small class="rail-badge bg-snowy-mint-600" />
          </button>
          <button type="button" aria-label="Günlük özet" :aria-current="state.pane === 'brief' ? 'page' : undefined" class="rail-button" @click="go('brief')">
            <UiSystemIcon name="knot" weight="semibold" class="brief-knot size-6" />
            <UiCountBadge :count="state.approved ? 0 : 1" small class="rail-badge bg-[#ff3b30]" />
          </button>
        </div>
        <div class="mt-3 mb-3.25 h-px shrink-0 bg-[#dedcda]" />
        <div class="grid flex-1 content-start gap-1">
          <span v-for="item in ONLINE" :key="item.person" class="grid size-10 place-items-center">
            <span class="relative flex">
              <LandingDemoAvatar :person="item.person" :size="24" />
              <span class="absolute -right-px -bottom-px size-2 rounded-full ring-2 ring-desert-storm-50" :class="item.dot" />
            </span>
          </span>
          <span v-for="person in AWAY" :key="person" class="grid size-10 place-items-center"><LandingDemoAvatar :person="person" :size="24" class="opacity-20" /></span>
        </div>
        <span class="mt-1 grid size-10 place-items-center text-black/60"><UiSystemIcon name="gearshape" weight="semibold" class="size-6" /></span>
      </nav>
      <div
        class="relative my-3 mr-3 flex min-w-0 flex-1 overflow-hidden rounded-2xl border border-black/15 bg-white in-[.compact]:m-0 in-[.compact]:rounded-none in-[.compact]:border-0">
        <LandingDemoTickets v-if="state.pane === 'tickets'" />
        <LandingDemoMessages v-else-if="state.pane === 'messages'" />
        <UiScrollFade v-else-if="state.pane === 'brief'" color="desert-storm-25" class="brief flex-1 bg-desert-storm-25">
          <div class="mx-auto max-w-150 px-4 py-9"><LandingBriefCard /></div>
        </UiScrollFade>
        <div v-else class="grid flex-1 grid-cols-5 content-start gap-3 overflow-hidden p-4 in-[.compact]:grid-cols-2">
          <div :class="NOTE" class="bg-[#e2d8fd] text-black/40">Not yaz...</div>
          <div v-for="note in NOTES" :key="note.when" :class="NOTE" :style="{ background: note.color }">
            <span class="whitespace-pre-line">{{ note.text }}</span>
            <time class="mt-auto pt-2 text-[0.8125rem] text-black/40">{{ note.when }}</time>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
