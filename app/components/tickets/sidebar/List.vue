<script setup lang="ts">
const props = defineProps<{
  tickets: any[];
}>();

const GROUP_LABELS: Record<number, string> = {
  1: "SENİN ONAYINI BEKLEYENLER",
  2: "YENİ GELEN",
  3: "ÜZERİNDE ÇALIŞTIKLARIM",
  4: "BENİM TALEPLERİM",
  5: "TAMAMLADIKLARIM · ONAY BEKLİYOR",
  6: "EKİBİM",
  7: "KAPALI",
};

type DisplayItem = { type: "header"; label: string } | { type: "ticket"; ticket: any };

const displayList = computed<DisplayItem[]>(() => {
  const items: DisplayItem[] = [];
  let lastGroup = -1;
  for (const ticket of props.tickets) {
    const g = ticket.sort_group as number;
    if (g !== lastGroup) {
      items.push({ type: "header", label: GROUP_LABELS[g] ?? "" });
      lastGroup = g;
    }
    items.push({ type: "ticket", ticket });
  }
  return items;
});
</script>

<template>
  <div class="flex flex-col">
    <template v-for="(item, i) in displayList" :key="i">
      <div
        v-if="item.type === 'header'"
        class="bg-desert-storm-50 sticky top-0 z-10 border-t border-b border-black/5 px-4 py-1.5 text-xs font-semibold tracking-wide text-black/40">
        {{ item.label }}
      </div>
      <TicketsSidebarItem v-else :ticket="item.ticket" />
    </template>
  </div>
</template>
