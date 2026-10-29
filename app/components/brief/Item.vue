<script setup lang="ts">
// A ticket in the brief: what it is, how long it has waited, the one-tap buttons and, opened, why it is here.
const props = defineProps<{ item: DailyBriefItem; section: "expected" | "stuck"; divider?: boolean; open?: boolean }>();
defineEmits<{ toggle: [] }>();

const { data, act, snooze, openTicket, nameOf } = useDailyBrief();
const { userMap } = useWorkspace();
const today = computed(() => data.value?.today ?? localToday());

const buttons = computed(() => briefButtons(props.section, props.item, nameOf));
// A reminder also reaches the person it tags
const notified = computed(() =>
  [...new Set([...(props.section === "stuck" && props.item.holder.user_id ? [props.item.holder.user_id] : []), ...props.item.notify])].map(nameOf).filter(Boolean),
);
const days = computed(() => briefDays(props.item.waiting_since, today.value));
const sub = computed(() => {
  if (props.section === "stuck") return props.item.holder.user_id ? nameOf(props.item.holder.user_id) : (props.item.holder.outsider ?? undefined);
  // Who is waiting on the person: whoever passed the move to them
  return props.item.issue?.text ?? (props.item.since_by ? nameOf(props.item.since_by) : undefined);
});

const sameSource = (n: number) => n > 0 && props.item.quotes[n - 1]?.id === props.item.quotes[n]?.id;

const menu = computed(() => [
  [
    { label: `Talebi aç #${props.item.number}`, onSelect: () => openTicket(props.item) },
    { label: "Yarın tekrar sor", onSelect: () => snooze(props.item) },
  ],
]);
</script>

<template>
  <BriefRow :title="item.title" :sub="sub" :divider="divider" :open="open" @toggle="$emit('toggle')">
    <span v-if="item.due === today" class="shrink-0 text-[0.8125rem] text-(--brief-red)">Bugün</span>
    <span v-else class="shrink-0 text-[0.8125rem]" :class="days >= 14 ? 'text-(--brief-red)' : 'text-(--brief-secondary)'">
      {{ briefDuration(days) }}
    </span>
    <span class="flex gap-2">
      <button
        v-for="b in buttons"
        :key="b.label"
        type="button"
        class="brief-press h-[2.125rem] shrink-0 cursor-pointer rounded-full px-4 text-[0.9375rem] font-semibold"
        :class="b.primary ? 'brief-glass-tint' : 'brief-glass-soft text-(--brief-label)'"
        @click="act([item], () => b)">
        {{ b.label }}
      </button>
    </span>
    <!-- Above the brief sheet (z-40), which the menu would otherwise open behind -->
    <UDropdownMenu :items="menu" :content="{ align: 'end', side: 'bottom', sideOffset: 6 }" :ui="{ content: 'z-50' }">
      <button
        type="button"
        aria-label="Diğer seçenekler"
        class="brief-press flex size-[2.125rem] cursor-pointer items-center justify-center rounded-full text-(--brief-secondary) hover:bg-(--brief-soft)">
        <svg viewBox="0 0 24 24" class="size-[1.125rem]" fill="currentColor" aria-hidden="true">
          <circle cx="6" cy="12" r="1.3" />
          <circle cx="12" cy="12" r="1.3" />
          <circle cx="18" cy="12" r="1.3" />
        </svg>
      </button>
    </UDropdownMenu>

    <template #detail>
      <div class="space-y-3.5 pt-1">
        <p class="text-[0.9375rem] leading-5 text-(--brief-label)">{{ item.summary }}</p>
        <div v-if="item.quotes.length" class="space-y-3 rounded-2xl bg-(--brief-well) p-3">
          <div v-for="(q, n) in item.quotes" :key="q.id + q.text" class="flex gap-2.5">
            <!-- A run of quotes from one message shows who and when once -->
            <span v-if="sameSource(n)" class="w-6 shrink-0" />
            <UiAvatar v-else-if="q.by" :path="userMap.get(q.by)?.avatar_path" :name="nameOf(q.by)" size="xs" />
            <div class="min-w-0 flex-1">
              <div v-if="q.by && !sameSource(n)" class="flex gap-1 text-[0.8125rem]">
                <span class="font-semibold text-(--brief-label)">{{ nameOf(q.by) }}</span>
                <span v-if="q.at" class="text-(--brief-secondary)">{{ new Date(q.at).toLocaleDateString("tr-TR", { day: "numeric", month: "long" }) }}</span>
              </div>
              <p class="mt-0.5 text-[0.9375rem] leading-5 text-(--brief-label)">{{ q.text }}</p>
            </div>
          </div>
        </div>
        <div class="space-y-1">
          <p v-for="b in buttons.filter((b) => briefEffect(b, notified))" :key="b.label" class="text-[0.8125rem] leading-[1.125rem] text-(--brief-secondary)">
            <span class="font-semibold">{{ b.label }}:</span> {{ briefEffect(b, notified) }}
          </p>
        </div>
      </div>
    </template>
  </BriefRow>
</template>
