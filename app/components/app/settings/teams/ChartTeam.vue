<script setup lang="ts">
// A team on the chart: its name on the line down to the card of its supervisors, its members below. The teams under the
// default team stand in a row; `nested`, a team a member runs stands in the row of their teams under that member's card,
// so its card shows only its other supervisors, and with none its members come straight under its name. The card of one
// supervisor chooses them; of several, or none, it chooses the team. The line down keeps its strength while the team has a part in what's chosen, and turns blue for
// a nested team that lights up. The line across belongs to the row, which may colour its halves (`--bus-in`, `--bus-out`)
// and says where it turns down at an end (`turn`): there its half is a rounded corner down to the team's name, as a
// member's branch is.
const props = defineProps<{ team: WorkspaceTeam; nested?: boolean; turn?: "start" | "end" }>();

const chart = inject(ORG_CHART)!;

const IN = "before:absolute before:-top-[0.75px] before:left-0 first:before:hidden";
const OUT = "after:absolute after:-top-[0.75px] after:right-0 last:after:hidden";
const STRAIGHT_IN = "before:w-1/2 before:border-t-[1.5px] before:border-[var(--bus-in,var(--chart-line))]";
const STRAIGHT_OUT = "after:w-1/2 after:border-t-[1.5px] after:border-[var(--bus-out,var(--chart-line))]";
const TURN_IN =
  "before:h-[calc(1rem+0.75px)] before:w-[calc(50%+0.75px)] before:rounded-tr-[0.5625rem] before:border-t-[1.5px] before:border-r-[1.5px] before:border-[var(--bus-in,var(--chart-line))]";
const TURN_OUT =
  "after:h-[calc(1rem+0.75px)] after:w-[calc(50%+0.75px)] after:rounded-tl-[0.5625rem] after:border-t-[1.5px] after:border-l-[1.5px] after:border-[var(--bus-out,var(--chart-line))]";

const heads = computed(() =>
  props.nested ? props.team.supervisors.filter((user) => user.auth_user_id !== chart.tree.value.hangsFrom(props.team.id)?.user.auth_user_id) : props.team.supervisors,
);
const headIds = computed(() => heads.value.map((user) => user.auth_user_id));
const lone = computed(() => (heads.value.length === 1 ? heads.value[0]! : null));
const subtitle = computed(() => (lone.value ? undefined : heads.value.length ? heads.value.map((user) => user.first_name).join(", ") : "Takımı aç ve sorumlu ekle"));
const card = computed(() => !props.nested || heads.value.length > 0);

const column = computed(() => ["relative px-1.75", IN, OUT, props.turn === "end" ? TURN_IN : STRAIGHT_IN, props.turn === "start" ? TURN_OUT : STRAIGHT_OUT]);
const line = computed(() => (props.nested && chart.lit(props.team) ? "border-(--chart-lit)" : chart.faded(props.team) ? "border-(--chart-line)" : "border-(--chart-line-full)"));

const choose = () => {
  if (lone.value) chart.focus(lone.value.auth_user_id);
  else chart.select(props.team.id);
};
</script>

<template>
  <div :class="column" :data-team="team.id">
    <div :class="nested ? 'w-45.5' : 'w-52.5'" :data-column="nested ? undefined : ''">
      <span class="mx-auto block h-4 w-0 border-l-[1.5px]" :class="turn ? 'border-transparent' : line" />
      <AppSettingsTeamsChartLabel :team="team" class="mx-auto" />
      <span v-if="card || team.members.length" class="mx-auto block h-2.5 w-0 border-l-[1.5px]" :class="line" />
      <template v-if="card">
        <AppSettingsTeamsChartCard
          :people="heads"
          :subtitle="subtitle"
          :tone="chart.tone(headIds)"
          :aria-pressed="lone ? chart.focusId.value === lone.auth_user_id : chart.teamId.value === team.id"
          @click="choose" />
        <AppSettingsTeamsChartMembers :team="team" />
      </template>
      <AppSettingsTeamsChartMembers v-else :team="team" nested />
    </div>
  </div>
</template>
