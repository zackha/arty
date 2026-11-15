<script setup lang="ts">
// A ticket in the brief: what it is, how long it has waited, the one-tap buttons and, opened, why it is here.
const props = defineProps<{ item: DailyBriefItem; section: "expected" | "stuck"; divider?: boolean; open?: boolean }>();
defineEmits<{ toggle: [] }>();

const { data, act, snooze, openTicket, nameOf } = useDailyBrief();
const { userMap } = useWorkspace();
const today = computed(() => data.value?.today ?? localToday());

const buttons = computed(() => briefButtons(props.section, props.item, nameOf));
const wait = computed(() => briefWait(props.item, today.value));
const sub = computed(() => briefItemSub(props.item, props.section === "stuck", nameOf));

const sameSource = (n: number) => n > 0 && props.item.quotes[n - 1]?.id === props.item.quotes[n]?.id;
</script>

<template>
  <BriefRow :title="item.title" :sub="sub" :divider="divider" :open="open" @toggle="$emit('toggle')">
    <span class="shrink-0 text-[0.8125rem]" :class="wait.late ? 'text-(--brief-red)' : 'text-(--brief-secondary)'">{{ wait.text }}</span>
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
    <!-- The same menu as a ticket's description and comments have -->
    <UPopover arrow :content="{ align: 'center', side: 'bottom', sideOffset: 4 }">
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
      <template #content>
        <div class="space-y-0.5 p-1.5">
          <button class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm hover:bg-black/5" @click="openTicket(item)">
            <UIcon name="i-akar-icons-link-out" class="size-3.5 shrink-0 text-black/50" />
            Talebi aç #{{ item.number }}
          </button>
          <button class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm hover:bg-black/5" @click="snooze(item)">
            <UIcon name="i-akar-icons-clock" class="size-3.5 shrink-0 text-black/50" />
            Yarın tekrar sor
          </button>
        </div>
      </template>
    </UPopover>

    <template #detail>
      <div class="space-y-3.5 pt-1">
        <p class="text-[0.9375rem] leading-5 text-(--brief-label)">{{ item.summary }}</p>
        <div v-if="item.quotes.length" class="space-y-3 rounded-2xl bg-(--brief-well) p-3">
          <div v-for="(q, n) in item.quotes" :key="q.id + q.text" class="flex gap-2.5">
            <!-- A run of quotes from one message shows who and when once -->
            <span v-if="sameSource(n)" class="w-6 shrink-0" />
            <UiAvatar v-else-if="q.by" :user="userMap.get(q.by)" size="xs" />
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
          <p v-for="b in buttons.filter((b) => briefEffect(b))" :key="b.label" class="text-[0.8125rem] leading-[1.125rem] text-(--brief-secondary)">
            <span class="font-semibold">{{ b.label }}:</span> {{ briefEffect(b) }}
          </p>
        </div>
      </div>
    </template>
  </BriefRow>
</template>
