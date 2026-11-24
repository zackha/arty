<script setup lang="ts">
// One card of the organization chart: a person, a team's supervisors (their faces overlapping when there are several, an
// empty face when there are none) or, `dashed`, a member whose own teams are drawn under another team, saying where on
// two lines. A person's other teams (`others`) are counted on their face. What lights up for the person or team chosen
// comes as `tone`.
const props = defineProps<{ people: WorkspaceUser[]; subtitle?: string; tone?: ChartTone; dashed?: boolean; others?: string[] }>();

const TONES: Record<ChartTone | "none", string> = {
  none: "bg-white shadow-[0_0_0_0.5px_rgb(0_0_0/0.09),0_1px_2px_rgb(0_0_0/0.05),0_6px_16px_-8px_rgb(0_0_0/0.1)]",
  strong: "bg-white shadow-[0_0_0_2px_var(--color-blue-500),0_10px_28px_-10px_rgb(48_128_255/0.55)]",
  ring: "bg-blue-50 shadow-[0_0_0_1px_rgb(48_128_255/0.45),0_1px_2px_rgb(0_0_0/0.04)]",
  dim: "bg-white opacity-35 saturate-10 shadow-[0_0_0_0.5px_rgb(0_0_0/0.09)]",
};
const DASHED_TONES: Record<ChartTone | "none", string> = {
  none: "border-black/18 bg-white/45",
  strong: "border-blue-500 bg-blue-50",
  ring: "border-blue-500/50 bg-white/60",
  dim: "border-black/18 bg-white/45 opacity-35",
};

// Several people go by their count, by name in full on hover
const title = computed(() => (props.people.length > 1 ? `${props.people.length} sorumlu` : personName(props.people[0]) || "Sorumlu yok"));
</script>

<template>
  <button
    type="button"
    class="relative flex w-full cursor-pointer items-center gap-2.5 rounded-[0.875rem] px-2.5 text-left after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] hover:after:bg-black/3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500/60"
    :class="dashed ? ['h-14.5 border-[1.5px] border-dashed', DASHED_TONES[tone ?? 'none']] : ['h-13.5', TONES[tone ?? 'none']]"
    :title="people.length > 1 ? people.map(personName).join(', ') : undefined">
    <span v-if="!people.length" class="grid size-8 shrink-0 place-items-center rounded-full border-[1.5px] border-dashed border-black/25 text-black/40">
      <UiSystemIcon name="plus" weight="medium" class="size-2.75" />
    </span>
    <span v-else class="relative shrink-0">
      <span class="flex -space-x-2.5">
        <UiAvatar
          v-for="person in people.slice(0, 3)"
          :key="person.auth_user_id"
          :user="person"
          :size="dashed ? 'xs' : 'md'"
          :class="[dashed && 'size-6.5', people.length > 1 && 'ring-2 ring-white']" />
      </span>
      <span
        v-if="others?.length"
        :title="`Ayrıca: ${others.join(', ')}`"
        class="absolute -right-1 -bottom-0.75 h-3.75 min-w-3.75 rounded-full bg-white px-0.75 text-center text-[0.5625rem]/3.75 font-bold text-black/60 shadow-[0_0_0_0.5px_rgb(0_0_0/0.16),0_1px_2px_rgb(0_0_0/0.12)]">
        +{{ others.length }}
      </span>
    </span>
    <span class="min-w-0 flex-1">
      <span
        class="block truncate tracking-[-0.01em]"
        :class="[dashed ? 'text-[0.78125rem]/3.75 font-medium' : 'text-[0.8125rem]/4 font-semibold', tone === 'strong' && 'text-blue-600']">
        {{ title }}
      </span>
      <span v-if="dashed" class="mt-px line-clamp-2 text-[0.6875rem]/3.5 text-black/50">
        <UiSystemIcon name="arrow.turn.down.right" weight="medium" class="me-0.75 size-2.5 align-[-0.0625rem]" />{{ subtitle }}
      </span>
      <span v-else class="mt-px block truncate text-[0.71875rem]/3.5 text-black/50">{{ subtitle ?? people[0]?.description }}</span>
    </span>
  </button>
</template>
