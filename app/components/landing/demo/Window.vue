<script setup lang="ts">
const { state } = useLandingDemo();

const TITLES = { tickets: "Talepler", messages: "Mesajlar", notes: "Notlar" };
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

const go = (pane: (typeof RAIL)[number]["pane"]) => {
  state.pane = pane;
  state.sheet = false;
};

// Esc closes the brief sheet, as in the app. On the document: the button that had focus may be gone by the time Esc comes.
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape" && state.sheet) state.sheet = false;
};
onMounted(() => document.addEventListener("keydown", onKeydown));
onBeforeUnmount(() => document.removeEventListener("keydown", onKeydown));

// Once the sheet closes, focus left on nothing or inside it goes back to what opened it; focus moved on (the rail) stays.
// A tab that is no longer selected gives way to its list's selected tab. After the render, so that tab is the new one.
let opener: Element | null = null;
watch(
  () => state.sheet,
  (open) => {
    const focused = document.activeElement;
    if (open) {
      opener = focused;
      return;
    }
    let target = !focused || focused === document.body || focused.closest('[role="dialog"]') ? opener : focused;
    if (target?.matches('[role="tab"]:not([aria-selected="true"])')) target = target.closest('[role="tablist"]')!.querySelector('[aria-selected="true"]');
    if (target instanceof HTMLElement && target !== focused && target.isConnected) target.focus({ preventScroll: true });
    opener = null;
  },
  { flush: "post" },
);
</script>

<template>
  <div class="relative h-full bg-desert-storm-50 text-[0.8125rem] leading-[1.125rem] text-black in-[.compact]:text-sm">
    <div class="absolute inset-x-0 top-0 z-2 flex h-7 items-center justify-center text-xs font-semibold text-black/50 in-[.compact]:hidden">
      <span class="absolute top-2 left-3.5 flex gap-2 *:size-3 *:rounded-full *:shadow-[inset_0_0_0_0.5px_rgb(0_0_0/0.14)]"
        ><span class="bg-[#ff5f57]" /><span class="bg-[#febc2e]" /><span class="bg-[#28c840]"
      /></span>
      {{ TITLES[state.pane] }}
    </div>
    <div class="absolute inset-[1rem_0_0] z-1 flex in-[.compact]:inset-0 has-[[role=dialog]]:z-3">
      <nav class="flex w-16 shrink-0 flex-col gap-2 p-3 in-[.compact]:hidden" aria-label="Örnek uygulama menüsü">
        <button
          v-for="item in RAIL"
          :key="item.pane"
          type="button"
          :aria-label="item.label"
          :aria-current="state.pane === item.pane ? 'true' : undefined"
          class="relative grid size-10 cursor-pointer place-items-center rounded-xl text-black/60 hover:bg-zinc-800/10 aria-[current=true]:bg-zinc-800/10 aria-[current=true]:text-black"
          @click="go(item.pane)">
          <UiSystemIcon :name="state.pane === item.pane ? item.on : item.icon" weight="semibold" class="size-6" />
          <span
            v-if="item.pane === 'messages' && state.pane !== 'messages'"
            class="absolute -top-0.75 -right-0.75 grid size-4.5 place-items-center rounded-full bg-snowy-mint-600 text-[0.6875rem] font-extrabold text-white ring-2 ring-desert-storm-50"
            >1</span
          >
        </button>
        <hr class="border-zinc-800/10" />
        <div class="flex flex-col items-center gap-5 pt-2">
          <span v-for="item in ONLINE" :key="item.person" class="relative flex">
            <LandingDemoAvatar :person="item.person" :size="24" />
            <span class="absolute -right-px -bottom-px size-2 rounded-full ring-2 ring-desert-storm-50" :class="item.dot" />
          </span>
          <LandingDemoAvatar v-for="person in AWAY" :key="person" :person="person" :size="24" class="opacity-20" />
        </div>
        <span class="mt-auto grid h-10 place-items-center text-black/60"><UiSystemIcon name="gearshape" weight="semibold" class="size-6" /></span>
      </nav>
      <div
        class="relative my-3 mr-3 flex min-w-0 flex-1 overflow-hidden rounded-2xl border border-black/15 bg-white in-[.compact]:m-0 in-[.compact]:rounded-none in-[.compact]:border-0">
        <LandingDemoTickets v-if="state.pane === 'tickets'" />
        <LandingDemoMessages v-else-if="state.pane === 'messages'" />
        <div v-else class="grid flex-1 grid-cols-5 content-start gap-3 overflow-hidden p-4 in-[.compact]:grid-cols-2">
          <div :class="NOTE" class="bg-[#e2d8fd] text-black/40">Not yaz...</div>
          <div v-for="note in NOTES" :key="note.when" :class="NOTE" :style="{ background: note.color }">
            <span class="whitespace-pre-line">{{ note.text }}</span>
            <time class="mt-auto pt-2 text-[0.8125rem] text-black/40">{{ note.when }}</time>
          </div>
        </div>
      </div>
      <!-- The dim reaches over the title bar too, as in the app -->
      <Transition name="fade">
        <div v-if="state.sheet" class="absolute inset-[-1rem_0_0] z-6 bg-black/26 in-[.compact]:inset-0" />
      </Transition>
      <Transition name="brief-sheet">
        <div
          v-if="state.sheet"
          role="dialog"
          aria-label="Günlük özet"
          class="brief absolute inset-3 z-6 overflow-hidden rounded-[2.125rem] bg-(--brief-bg) shadow-[0_30px_60px_-20px_rgb(0_0_0/0.5)] in-[.compact]:inset-0 in-[.compact]:rounded-none">
          <span class="brief-glow in-[.compact]:before:scale-[30]" />
          <button
            type="button"
            aria-label="Kapat"
            class="brief-glass brief-press absolute top-3.5 right-3.5 z-2 flex size-10 cursor-pointer items-center justify-center rounded-full text-(--brief-label)"
            @click="state.sheet = false">
            <UiSystemIcon name="xmark" weight="medium" class="size-3.5" />
          </button>
          <div class="absolute inset-0 z-1 overflow-y-auto px-4 py-9">
            <div class="mx-auto max-w-150"><LandingBriefCard /></div>
          </div>
        </div>
      </Transition>
    </div>
  </div>
</template>
