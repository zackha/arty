<script setup lang="ts">
// One card of the organization chart: a team's supervisors at its head (`head`, their faces overlapping when there are
// several; one alone shows how many people's tickets they see), a member below, or, `dashed`, a member whose own teams
// are drawn under another team. What lights up for the person or team chosen comes as `tone`. The name keeps the first
// line to itself; the default slot sits at the end of the second.
const props = defineProps<{ people: WorkspaceUser[]; subtitle?: string; tone?: ChartTone; head?: boolean; dashed?: boolean }>();

const { teams } = useWorkspace();

const TONES: Record<ChartTone | "none", string> = {
  none: "bg-white shadow-[0_0_0_0.5px_rgb(0_0_0/0.1),0_2px_6px_rgb(0_0_0/0.04)]",
  strong: "bg-blue-50 shadow-[0_0_0_1.5px_var(--color-blue-500),0_6px_18px_rgb(48_128_255/0.18)]",
  ring: "bg-white shadow-[0_0_0_1.5px_rgb(48_128_255/0.45)]",
  dim: "bg-white opacity-30 shadow-[0_0_0_0.5px_rgb(0_0_0/0.1)]",
};
const DASHED_TONES: Record<ChartTone | "none", string> = {
  none: "border-black/20",
  strong: "border-blue-500 bg-blue-50",
  ring: "border-blue-500/45",
  dim: "border-black/20 opacity-30",
};

// Several people go by their first names, in full on hover
const title = computed(() => (props.people.length > 1 ? props.people.map((person) => person.first_name).join(", ") : personName(props.people[0]) || "Sorumlu yok"));
const look = computed(() => (props.dashed ? `border-[1.5px] border-dashed ${DASHED_TONES[props.tone ?? "none"]}` : TONES[props.tone ?? "none"]));
const sees = computed(() => (props.head && props.people.length === 1 ? supervisedUserIds(teams.value, props.people[0]!.auth_user_id).size - 1 : null));
</script>

<template>
  <button
    type="button"
    class="flex w-full cursor-pointer items-center text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500/60"
    :class="[dashed ? 'h-10 gap-1.75 rounded-[0.625rem] px-2' : 'h-13 gap-2 rounded-xl px-2', look]"
    :title="people.length > 1 ? people.map(personName).join(', ') : undefined">
    <span v-if="people.length" class="flex shrink-0 -space-x-3">
      <UiAvatar
        v-for="person in people.slice(0, 3)"
        :key="person.auth_user_id"
        :user="person"
        :size="dashed ? '2xs' : 'sm'"
        :class="[head && 'size-7.5', people.length > 1 && 'ring-2 ring-white']" />
    </span>
    <span class="min-w-0 flex-1">
      <span class="block truncate" :class="dashed ? 'text-[0.71875rem] font-medium' : 'text-[0.78125rem] font-semibold'">{{ title }}</span>
      <span class="flex items-center gap-1 text-[0.6875rem] text-black/50">
        <span class="min-w-0 flex-1 truncate">{{ subtitle ?? people[0]?.description }}</span>
        <span v-if="sees !== null" :title="`${sees} kişinin taleplerini görür`" class="flex shrink-0 items-center gap-0.5 font-semibold text-black/45">
          <UiSystemIcon name="eye" weight="medium" class="size-3" />
          {{ sees }}
        </span>
        <slot />
      </span>
    </span>
  </button>
</template>
