<script setup lang="ts">
// A team hanging under the default team: its name on the line down to the card of its supervisors, its members below.
// The card of one supervisor chooses them; of several, or none, it chooses the team. The line keeps its strength while
// the team has a part in what's chosen.
const props = defineProps<{ team: WorkspaceTeam }>();

const chart = inject(ORG_CHART)!;

const supervisorIds = computed(() => props.team.supervisors.map((user) => user.auth_user_id));
const lone = computed(() => (props.team.supervisors.length === 1 ? props.team.supervisors[0]! : null));
const subtitle = computed(() =>
  lone.value ? undefined : props.team.supervisors.length ? props.team.supervisors.map((user) => user.first_name).join(", ") : "Takımı aç ve sorumlu ekle",
);

const line = computed(() => (chart.faded(props.team) ? "bg-(--chart-line)" : "bg-(--chart-line-full)"));

const choose = () => {
  if (lone.value) chart.focus(lone.value.auth_user_id);
  else chart.select(props.team.id);
};
</script>

<template>
  <div class="w-52.5" :data-team="team.id">
    <span class="mx-auto block h-4 w-[1.5px]" :class="line" />
    <AppSettingsTeamsChartLabel :team="team" class="mx-auto" />
    <span class="mx-auto block h-2.5 w-[1.5px]" :class="line" />
    <AppSettingsTeamsChartCard
      :people="team.supervisors"
      :subtitle="subtitle"
      :tone="chart.tone(supervisorIds)"
      :aria-pressed="lone ? chart.focusId.value === lone.auth_user_id : chart.teamId.value === team.id"
      @click="choose" />
    <AppSettingsTeamsChartMembers :team="team" />
  </div>
</template>
