<script setup lang="ts">
// A calendar row: a day's payments added up as "Kasadan çıkacak", or one other dated item under its own name.
// A month tile stands for items with no day yet. Opened, every item, each opening its ticket.
const props = defineProps<{ row: BriefCalendarRow; today: string; divider?: boolean; open?: boolean }>();
defineEmits<{ toggle: [] }>();

const { openTicket } = useDailyBrief();

const KINDS: Record<string, string> = { deadline: "Son tarih", meeting: "Toplantı", cheque: "Çek", other: "Tarih" };
// "Akal Batu nakit ödeme" → "Akal Batu": the name at the start of a label
const nameOf = (label: string) => label.match(/^(\p{Lu}\S*\s?)+/u)?.[0].trim() || label;

const title = computed(() => (props.row.payments ? "Kasadan çıkacak" : props.row.items[0]!.label));
const sub = computed(() => {
  const [first] = props.row.items;
  if (!props.row.payments) return `${KINDS[first!.kind] ?? "Tarih"} · #${first!.number}`;
  const disputed = props.row.items.filter((i) => i.disputed);
  const unsure = disputed.length === 1 ? `${nameOf(disputed[0]!.label)} belirsiz` : disputed.length ? `${disputed.length} belirsiz` : "";
  return [`${props.row.items.length} ödeme`, unsure].filter(Boolean).join(" · ");
});
</script>

<template>
  <BriefRow :title="title" :sub="sub" :divider="divider" :open="open" inset @toggle="$emit('toggle')">
    <template #tile>
      <span class="flex h-9 w-8 shrink-0 flex-col items-center overflow-hidden rounded-[0.5625rem] bg-white shadow-[0_0_0_0.5px_var(--brief-sep),0_1px_2px_rgb(0_0_0/0.06)]">
        <span
          class="w-full text-center text-[0.5rem] leading-[0.6875rem] font-semibold tracking-wide uppercase"
          :class="row.date === today ? 'bg-(--brief-red) text-white' : 'text-(--brief-red)'">
          {{ briefMonth(row.date ?? `${row.month}-01`) }}
        </span>
        <span v-if="row.date" class="text-[0.9375rem] leading-[1.3125rem] font-medium text-(--brief-label)">{{ Number(row.date.slice(8)) }}</span>
        <span v-else class="text-[0.6875rem] leading-[1.3125rem] text-(--brief-secondary)">içi</span>
      </span>
    </template>
    <span v-if="row.total !== null" class="text-[0.9375rem] text-(--brief-label)">{{ briefMoney(row.total) }}</span>

    <template #detail>
      <div class="overflow-hidden rounded-2xl bg-(--brief-well)">
        <button
          v-for="(i, n) in row.items"
          :key="i.ticket_id + i.label"
          type="button"
          class="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left text-[0.9375rem] hover:bg-(--brief-soft)"
          :class="n ? 'border-t-[0.5px] border-(--brief-sep)' : ''"
          @click="openTicket(i)">
          <span class="flex min-w-0 items-center gap-2 text-(--brief-label)">
            <span class="truncate">{{ i.label }}</span>
            <span v-if="i.disputed" class="shrink-0 rounded-full bg-(--brief-orange)/15 px-2 py-px text-xs font-semibold text-(--brief-orange)">Belirsiz</span>
          </span>
          <span class="shrink-0 text-(--brief-secondary)">{{ i.amount ?? `#${i.number}` }}</span>
        </button>
      </div>
    </template>
  </BriefRow>
</template>
