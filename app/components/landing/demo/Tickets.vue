<script setup lang="ts">
const { state } = useLandingDemo();

const needle = computed(() => state.query.trim().toLocaleLowerCase("tr-TR").replace(/^#/, ""));
const groups = computed(() => {
  const out: { name: string; alert?: boolean; tickets: typeof state.tickets }[] = [];
  for (const ticket of state.tickets) {
    if (needle.value && !ticket.title.toLocaleLowerCase("tr-TR").includes(needle.value) && !String(ticket.id).includes(needle.value)) continue;
    const last = out[out.length - 1];
    if (last?.name === ticket.group) last.tickets.push(ticket);
    else out.push({ name: ticket.group, alert: ticket.alert, tickets: [ticket] });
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
    <LandingDemoListHead title="Arty for Mac" />
    <div class="relative mx-5">
      <UiSystemIcon name="magnifyingglass" weight="medium" class="absolute top-2.75 left-4.5 size-4.5 text-black/60" />
      <input
        v-model="state.query"
        placeholder="Talep ara veya #numara ile git"
        aria-label="Talep ara"
        class="bg-desert-storm-50 h-10 w-full rounded-full pr-4 pl-12 text-sm outline-none placeholder:text-black/55 focus:shadow-[0_0_0_2px_rgb(43_127_255/0.5)]" />
    </div>
    <div class="flex gap-1.5 px-5 pt-3 pb-2 font-medium">
      <span class="inline-flex h-8 items-center rounded-full border border-blue-200 bg-blue-50 px-3 text-blue-700">Tümü</span>
      <span class="inline-flex h-8 items-center gap-1.5 rounded-full border border-black/10 px-3 text-black/60"
        ><UiSystemIcon name="slider.horizontal.3" weight="medium" class="size-3.5" />Filtre</span
      >
    </div>
    <div class="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
      <template v-for="group in groups" :key="group.name">
        <div class="flex items-center gap-1.5 px-3 pt-2 pb-1.5 text-[0.6875rem] leading-5 font-medium tracking-wide text-black/50 uppercase">
          <UiSystemIcon v-if="group.alert" name="exclamationmark.circle.fill" weight="bold" class="size-3.5 text-red-500" />
          {{ group.name }}
          <UiSystemIcon name="chevron.right" weight="bold" class="size-2.5 rotate-90" />
        </div>
        <button
          v-for="item in group.tickets"
          :key="item.id"
          type="button"
          class="hover:bg-desert-storm-50 aria-[current=true]:bg-desert-storm-50 flex w-full cursor-pointer gap-2.5 rounded-xl p-3.5 text-left"
          :aria-current="item.id === state.ticketId ? 'true' : undefined"
          @click="open(item)">
          <span class="relative flex shrink-0">
            <LandingDemoAvatar :person="item.by" />
            <span
              v-if="item.badge"
              class="absolute -right-1 -bottom-1 grid size-4.5 place-items-center rounded-full bg-white"
              :class="item.badge === 'clock.fill' ? 'text-orange-400' : 'text-black/45'">
              <UiSystemIcon :name="item.badge" weight="medium" class="size-4.5" />
            </span>
          </span>
          <span class="flex min-w-0 flex-1 flex-col gap-1 font-medium">
            <span class="flex min-w-0 items-center gap-1.5" :class="item.unread ? 'font-semibold text-black' : 'text-black/50'">
              <span v-if="item.unread" class="size-2 shrink-0 rounded-full bg-blue-500" />
              <span class="truncate">
                <span class="mr-1 opacity-55">#{{ item.id }}</span
                ><template v-for="(part, i) in parts(item.title)" :key="i"
                  ><mark v-if="part.hit" class="rounded-[2px] bg-yellow-200/80 text-inherit">{{ part.text }}</mark
                  ><template v-else>{{ part.text }}</template></template
                >
              </span>
            </span>
            <span class="truncate text-[0.71875rem] leading-4 in-[.compact]:text-xs" :class="item.unread ? 'text-black/60' : 'text-black/40'">{{
              landingPreview(item.entries[item.entries.length - 1]!)
            }}</span>
          </span>
          <span class="flex shrink-0 flex-col items-end gap-2">
            <UiSystemIcon :name="STATUS_META[item.status].icon" weight="medium" class="size-4" :class="STATUS_META[item.status].tone" />
            <time class="text-[0.71875rem] leading-3 font-medium text-black/50 tabular-nums in-[.compact]:text-xs">{{ item.time }}</time>
          </span>
        </button>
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
