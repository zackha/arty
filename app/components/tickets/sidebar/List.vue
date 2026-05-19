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

const displayList = computed(() => {
  const items: ({ header: true; group: number } | { header: false; ticket: any })[] = [];
  let last = -1;
  for (const ticket of props.tickets) {
    const g = ticket.sort_group as number;
    if (g !== last) {
      items.push({ header: true, group: g });
      last = g;
    }
    if (!collapsed.value.has(g)) items.push({ header: false, ticket });
  }
  return items;
});
</script>

<template>
  <div class="flex flex-col">
    <template v-for="(item, i) in displayList" :key="i">
      <button
        v-if="item.header"
        class="flex w-full cursor-pointer items-center gap-1.5 px-5 py-1.5 text-left text-xs font-medium tracking-wide text-black/50 uppercase transition hover:text-black"
        @click="toggle(item.group)">
        <UiSystemIcon v-if="item.group === 1 || item.group === 2" name="exclamationmark.circle.fill" weight="bold" class="-mt-0.5 size-4 shrink-0 text-red-500" />
        {{ LABELS[item.group] }}
        <UiSystemIcon name="chevron.right" weight="bold" class="size-2.5 shrink-0 transition-transform" :class="collapsed.has(item.group) ? '' : 'rotate-90'" />
      </button>
      <div v-else class="flex flex-col p-2 pt-0">
        <TicketsSidebarItem :ticket="item.ticket" :query="props.query" />
      </div>
    </template>
  </div>
</template>
