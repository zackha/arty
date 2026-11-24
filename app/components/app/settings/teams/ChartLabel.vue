<script setup lang="ts">
// A team's name on the chart, a capsule on the line its card hangs from, with how many people are in it. It chooses the
// team, and steps back with the team's supervisors when they do.
const props = defineProps<{ team: WorkspaceTeam }>();

const chart = inject(ORG_CHART)!;

const size = computed(() => props.team.supervisors.length + props.team.members.length);
const chosen = computed(() => chart.teamId.value === props.team.id);
</script>

<template>
  <button
    type="button"
    class="flex h-5 w-fit max-w-full cursor-pointer items-center gap-1.25 rounded-full px-3.5 text-[0.625rem] font-semibold tracking-[0.05em] whitespace-nowrap uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500/60"
    :class="[chosen ? 'bg-blue-500 text-white' : 'bg-white text-black/60 shadow-[0_0_0_0.5px_rgb(0_0_0/0.1),0_1px_2px_rgb(0_0_0/0.04)]', chart.faded(team) && 'opacity-40']"
    :aria-pressed="chosen"
    :title="`${team.name} · ${size} kişi`"
    @click="chart.select(team.id)">
    <span class="truncate">{{ team.name }}</span>
    <span class="tracking-normal opacity-55">{{ size }}</span>
  </button>
</template>
