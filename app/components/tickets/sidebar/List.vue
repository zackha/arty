<script setup lang="ts">
const props = defineProps<{ tickets: any[]; query?: string }>();

const LABELS: Record<number, string> = {
  1: "ONAY BEKLİYOR",
  2: "İŞLEM BEKLİYOR",
  3: "MENTION",
  4: "ÜZERİNDE ÇALIŞTIKLARIM",
  5: "BENİM TALEPLERİM",
  6: "TAMAMLADIKLARIM",
  7: "EKİBİM",
  8: "KAPALI",
};

const collapsed = ref<Set<number>>(
  (() => {
    try {
      return new Set<number>(JSON.parse(localStorage.getItem("tickets:sidebar:collapsed") ?? "[]"));
    } catch {
      return new Set<number>();
    }
  })(),
);

const toggle = (g: number) => {
  const next = new Set(collapsed.value);
  next.has(g) ? next.delete(g) : next.add(g);
  collapsed.value = next;
  try {
    localStorage.setItem("tickets:sidebar:collapsed", JSON.stringify([...next]));
  } catch {}
};

// Each group's header shows how many tickets it holds in all (the server counts closed ones that aren't paged in yet),
// collapsed or not
const displayList = computed(() => {
  const items: ({ header: true; group: number; count: number } | { header: false; ticket: any })[] = [];
  let last = -1;
  for (const ticket of props.tickets) {
    const g = ticket.sort_group as number;
    if (g !== last) {
      items.push({ header: true, group: g, count: ticket.group_total });
      last = g;
    }
    if (!collapsed.value.has(g)) items.push({ header: false, ticket });
  }
  return items;
});

// The next page of closed tickets, which the sidebar asks for as the list nears its end; none while their group is
// collapsed. A failed page is asked for again by the next scroll.
const { loadMoreClosed } = useTickets();
const loadMore = () => {
  if (!collapsed.value.has(TICKET_CLOSED_GROUP)) loadMoreClosed().catch(() => {});
};
defineExpose({ loadMore });
</script>

<template>
  <div class="flex flex-col">
    <!-- Keyed by group and ticket, so a ticket arriving at the top or a page arriving at the end patches only those rows -->
    <template v-for="item in displayList" :key="item.header ? `group-${item.group}` : item.ticket.id">
      <!-- More room above than below, so a header reads as part of the group under it; aligned with the rows' avatars.
           Sized and toned like the rows' subline, so it stays behind the tickets even when they are all read.
           The chevron sits on the caps' centre and the rows' status icon column, which its SVG misses by a hair. -->
      <button
        v-if="item.header"
        class="group flex w-full cursor-pointer items-center gap-2.5 px-5.5 pt-4 pb-2.75 text-left text-xs/4 font-[450] tracking-[0.04em] text-black/40 hover:text-zinc-900"
        :aria-expanded="!collapsed.has(item.group)"
        @click="toggle(item.group)">
        {{ LABELS[item.group] }}
        <span class="text-black/25 tabular-nums">{{ item.count }}</span>
        <UiSystemIcon
          name="chevron.right"
          weight="bold"
          class="ms-auto me-0.75 size-2.5 shrink-0 -translate-y-[0.75px] text-black/35 transition-transform"
          :class="collapsed.has(item.group) ? '' : 'rotate-90 opacity-0 group-hover:opacity-100'" />
      </button>
      <div v-else class="flex flex-col p-2 pt-0">
        <TicketsSidebarItem :ticket="item.ticket" :query="props.query" />
      </div>
    </template>
  </div>
</template>
