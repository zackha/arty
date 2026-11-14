<script setup lang="ts">
const { state } = useLandingDemo();

const needle = computed(() => state.query.trim().toLocaleLowerCase("tr-TR").replace(/^#/, ""));
const groups = computed(() => {
  const out: { name: string; tickets: typeof state.tickets }[] = [];
  for (const ticket of state.tickets) {
    if (needle.value && !ticket.title.toLocaleLowerCase("tr-TR").includes(needle.value) && !String(ticket.id).includes(needle.value)) continue;
    const last = out[out.length - 1];
    if (last?.name === ticket.group) last.tickets.push(ticket);
    else out.push({ name: ticket.group, tickets: [ticket] });
  }
  return out;
});
const parts = (title: string) => {
  const at = needle.value ? title.toLocaleLowerCase("tr-TR").indexOf(needle.value) : -1;
  if (at < 0) return [{ text: title }];
  return [{ text: title.slice(0, at) }, { text: title.slice(at, at + needle.value.length), hit: true }, { text: title.slice(at + needle.value.length) }];
};
const ticket = computed(() => state.tickets.find((item) => item.id === state.ticketId)!);

// The detail's property chips at the demo's scale: inside the 1px border a glyph sits 7px in and an avatar 5px, so both
// are concentric with the pill's end, as in the detail.
const PILL = "flex min-h-8 items-center gap-1.5 rounded-full border border-black/10 bg-white pr-2.5 leading-4 whitespace-nowrap";

const thread = ref<HTMLElement>();
const open = (item: (typeof state.tickets)[number]) => {
  state.ticketId = item.id;
  item.unread = false;
  state.draft = "";
};
const send = async () => {
  const text = state.draft.trim();
  if (!text) return;
  ticket.value.entries.push({ by: "mehmet", when: "şimdi", text });
  ticket.value.time = "şimdi";
  state.draft = "";
  await nextTick();
  thread.value!.scrollTop = thread.value!.scrollHeight;
};
</script>

<template>
  <div class="flex w-100 shrink-0 flex-col border-r border-black/10 in-[.compact]:w-full in-[.compact]:border-0">
    <!-- The tickets sidebar at the demo's scale: Header.vue, Search.vue, Tabs.vue, List.vue's group headers, Item.vue -->
    <LandingDemoListHead title="Arty for Mac" brand />
    <div class="relative mx-5">
      <UiSystemIcon name="magnifyingglass" weight="medium" class="absolute top-1/2 left-4.25 size-4.25 -translate-y-[calc(50%+0.75px)] text-black/60" />
      <input
        v-model="state.query"
        placeholder="Talep ara veya #numara ile git"
        aria-label="Talep ara"
        class="h-10 w-full rounded-full bg-desert-storm-50 pr-4 pl-12 text-sm outline-none placeholder:text-black/55 not-focus:hover:ring-1 not-focus:hover:ring-black/20 focus:bg-white focus:ring-2 focus:ring-blue-500" />
    </div>
    <div class="flex gap-2 px-5 pt-2.5 pb-1 text-sm font-semibold">
      <span class="inline-flex h-8 items-center rounded-full bg-blue-100 px-3.25 text-blue-800 ring-1 ring-blue-300 ring-inset">Tümü</span>
      <span class="inline-flex h-8 items-center rounded-full px-3.25 text-black/60 ring-1 ring-black/20 ring-inset">Okunmamış</span>
      <span class="ml-auto inline-flex h-8 items-center gap-1.5 rounded-full px-3.25 text-black/60 ring-1 ring-black/20 ring-inset"
        ><UIcon name="i-akar-icons-sort" class="size-3.5" />Filtre</span
      >
    </div>
    <div class="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
      <template v-for="group in groups" :key="group.name">
        <div class="flex gap-2.5 px-3.5 pt-4 pb-2.75 text-xs/4 font-[450] tracking-[0.04em] text-black/40 uppercase">
          {{ group.name }}<span class="text-black/25 tabular-nums">{{ group.tickets.length }}</span>
        </div>
        <div class="flex flex-col gap-2">
          <button
            v-for="item in group.tickets"
            :key="item.id"
            type="button"
            class="flex w-full cursor-pointer gap-2.5 rounded-xl p-3.5 text-left hover:bg-desert-storm-50 aria-[current=true]:bg-desert-storm-50"
            :aria-current="item.id === state.ticketId ? 'true' : undefined"
            @click="open(item)">
            <LandingDemoAvatar :person="item.by" />
            <span class="flex min-w-0 flex-1 flex-col justify-center gap-1">
              <span class="flex min-w-0 items-baseline gap-2">
                <span class="min-w-0 flex-1 truncate" :class="item.unread ? 'font-semibold' : 'font-medium text-black/55'"
                  ><span v-if="item.unread" class="me-1.5 inline-block size-2 rounded-full bg-blue-500 align-[calc(0.3635em-0.25rem)]" /><template
                    v-for="(part, i) in parts(item.title)"
                    :key="i"
                    ><mark v-if="part.hit" class="rounded-[2px] bg-yellow-200/80 text-inherit">{{ part.text }}</mark
                    ><template v-else>{{ part.text }}</template></template
                  ></span
                >
                <time class="shrink-0 text-[0.71875rem] text-black/55 tabular-nums in-[.compact]:text-xs">{{ item.time }}</time>
              </span>
              <span class="truncate text-[0.71875rem] leading-4 in-[.compact]:text-xs" :class="item.unread ? 'text-black/75' : 'text-black/50'">{{
                landingPreview(item.entries[item.entries.length - 1]!)
              }}</span>
            </span>
          </button>
        </div>
      </template>
      <div v-if="!groups.length" class="px-5 py-10 text-center text-black/45">“{{ state.query }}” için talep bulunamadı.</div>
    </div>
  </div>
  <div class="relative min-w-0 flex-1 bg-neutral-50 in-[.compact]:hidden">
    <div ref="thread" class="absolute inset-0 grid grid-cols-[minmax(0,1fr)_14rem] content-start gap-x-6 overflow-y-auto px-6 pt-7 pb-25">
      <h3 class="col-span-full mb-6 ml-14 text-xl leading-[1.625rem] font-semibold tracking-[-0.016em]">
        {{ ticket.title }} <em class="font-medium text-black/35 not-italic">#{{ ticket.id }}</em>
      </h3>
      <div class="min-w-0">
        <div class="relative min-w-0 space-y-3 before:absolute before:inset-y-0 before:left-[4.75rem] before:w-px before:bg-black/10">
          <LandingDemoEntry v-for="(entry, i) in ticket.entries" :key="i" :entry="entry" />
        </div>
        <div class="mt-6 flex gap-4">
          <LandingDemoAvatar person="mehmet" />
          <form class="min-w-0 flex-1" @submit.prevent="send">
            <p class="mt-2 mb-3 font-semibold">Yorum yaz</p>
            <div
              class="rounded-xl border border-black/10 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] focus-within:border-blue-500 focus-within:shadow-[0_0_0_3px_rgb(43_127_255/0.18)]">
              <textarea
                v-model="state.draft"
                placeholder="ek bilgi, güncelleme veya not paylaşın..."
                aria-label="Yorum"
                class="block h-16 w-full resize-none p-3 leading-5 outline-none placeholder:text-black/40" />
              <div class="flex items-center justify-between px-3 py-2 text-black/50">
                <UiSystemIcon name="paperclip" weight="medium" class="size-4.5" />
                <button
                  type="submit"
                  :disabled="!state.draft.trim()"
                  class="button h-8 bg-blue-500 px-3.5 text-[0.8125rem] disabled:cursor-default disabled:border-transparent disabled:bg-black/7 disabled:text-black/35 disabled:shadow-none">
                  Gönder
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
      <aside class="sticky top-0 flex flex-col items-start gap-2.5 self-start pt-0.5 text-xs font-medium">
        <div :class="PILL" class="pl-1.75">
          <UiSystemIcon :name="STATUS_META[ticket.status].icon" weight="medium" class="size-4" :class="STATUS_META[ticket.status].tone" />
          {{ STATUS_META[ticket.status].label }}
        </div>
        <div :class="PILL" class="pl-1.25">
          <LandingDemoAvatar :person="ticket.assignee" :size="20" />
          {{ LANDING_PEOPLE[ticket.assignee].name }}
        </div>
        <div :class="PILL" class="pl-1.75">
          <UiSystemIcon :name="PRIORITY_META[ticket.priority].icon" weight="bold" class="size-4" :class="PRIORITY_META[ticket.priority].menuIconClass" />
          {{ PRIORITY_META[ticket.priority].label }}
        </div>
      </aside>
    </div>
    <button
      type="button"
      class="brief brief-solid brief-press absolute right-5 bottom-5 z-3 flex h-12 cursor-pointer items-center gap-2.5 rounded-full pr-3.5 pl-5 text-base font-semibold"
      @click="state.sheet = true">
      Günlük özet
      <UiSystemIcon v-if="state.approved" name="checkmark.circle.fill" weight="medium" class="size-5.5 text-(--brief-green)" />
      <span v-else class="grid h-5.5 min-w-5.5 place-items-center rounded-full bg-(--brief-red) px-1.5 text-[0.8125rem] text-white">1</span>
    </button>
  </div>
</template>
