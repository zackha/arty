<script setup lang="ts">
// A team hanging under the default team: its name above the card of its supervisors, its members below. The card of one
// supervisor chooses them; of several, or none, it chooses the team.
const props = defineProps<{ team: WorkspaceTeam }>();

const chart = inject(ORG_CHART)!;

const supervisorIds = computed(() => props.team.supervisors.map((user) => user.auth_user_id));
const lone = computed(() => (props.team.supervisors.length === 1 ? props.team.supervisors[0]! : null));
const subtitle = computed(() => (lone.value ? undefined : props.team.supervisors.length ? `${props.team.supervisors.length} sorumlu` : "Takımı aç ve sorumlu ekle"));
const faded = computed(() => chart.tone(supervisorIds.value) === "dim" && !chart.forced(props.team));

const choose = () => {
  if (lone.value) chart.focus(lone.value.auth_user_id);
  else chart.select(props.team.id);
};
</script>

<template>
  <div class="w-37.5" :data-team="team.id">
    <div class="relative">
      <AppSettingsTeamsChartCard
        head
        :people="team.supervisors"
        :subtitle="subtitle"
        :tone="chart.tone(supervisorIds)"
        :aria-pressed="lone ? chart.focusId.value === lone.auth_user_id : undefined"
        @click="choose" />
      <button
        type="button"
        class="absolute -top-2 left-2 max-w-33.5"
        :class="[CHART_LABEL, faded && 'opacity-30']"
        :title="`${team.name} · ${team.supervisors.length + team.members.length} kişi`"
        @click="chart.select(team.id)">
        {{ team.name }}
      </button>
    </div>
    <AppSettingsTeamsChartMembers :team="team" />
  </div>
</template>
