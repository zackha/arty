<script setup lang="ts">
// A team's members on the chart, one card each, hanging off a line from the team's head. Those whose own teams hang here
// come first, those teams folded into rows under their card until opened; one whose teams hang under another team
// shows as a dashed card saying where. More than five fold to the first four. `nested` lists a team opened under its
// supervisor's card: no line of its own, the cards under the team's name.
const props = defineProps<{ team: WorkspaceTeam; nested?: boolean }>();

const chart = inject(ORG_CHART)!;
const { teams } = useWorkspace();

const LIMIT = 5;
const FOLDED = 4;

// One line each item hangs from, and the stub to its card's middle (`MID`); the last stops there
const LINE = "relative ps-5.5 before:absolute before:top-0 before:left-3 before:w-[1.5px] before:bg-(--chart-line)";
const ITEM =
  "relative pb-1.5 last:pb-0 before:absolute before:top-0 before:-left-2.5 before:h-full before:w-[1.5px] before:bg-(--chart-line) after:absolute after:-left-2.5 after:h-[1.5px] after:w-2.5 after:bg-(--chart-line)";
const MID = { card: "after:top-6.5 last:before:h-6.5", dashed: "after:top-5 last:before:h-5", row: "after:top-3.25 last:before:h-3.25", title: "after:top-2.5 last:before:h-2.5" };
const FOLD = "mt-1.5 h-6 cursor-pointer rounded-full bg-black/6 px-2.5 text-xs font-medium text-black/65";

const showAll = ref(false);
const openRuns = ref(new Set<string>());

const ids = (users: WorkspaceUser[]) => users.map((user) => user.auth_user_id);

// Each member once: the teams they run here, where their teams are drawn when it's elsewhere, and their other teams
const rows = computed(() => {
  const all = props.team.members.map((user) => ({
    user,
    runs: chart.tree.value.runs(props.team.id, user.auth_user_id),
    drawnUnder: chart.tree.value.drawnUnder(props.team.id, user.auth_user_id),
    otherTeams: teams.value
      .filter((team) => !team.is_default && team.id !== props.team.id && ids([...team.supervisors, ...team.members]).includes(user.auth_user_id))
      .map((team) => team.name),
  }));
  const leads = all.filter((row) => row.runs.length || row.drawnUnder);
  return { leads: leads.length, all: [...leads, ...all.filter((row) => !leads.includes(row))] };
});

const folds = computed(() => rows.value.all.length > LIMIT && !chart.forced(props.team));
const shown = computed(() => (folds.value && !showAll.value ? rows.value.all.slice(0, Math.max(FOLDED, rows.value.leads)) : rows.value.all));

// A member's teams open by themselves for the person or team chosen in them
const runsForced = (user: WorkspaceUser, runs: WorkspaceTeam[]) => chart.focusId.value === user.auth_user_id || runs.some(chart.forced);
const runsOpen = (user: WorkspaceUser, runs: WorkspaceTeam[]) => openRuns.value.has(user.auth_user_id) || runsForced(user, runs);
const toggleRuns = (user: WorkspaceUser) => {
  if (!openRuns.value.delete(user.auth_user_id)) openRuns.value.add(user.auth_user_id);
};
const faded = (team: WorkspaceTeam) => chart.tone(ids(team.members)) === "dim" && !chart.forced(team);
</script>

<template>
  <div v-if="rows.all.length">
    <ul :class="nested ? 'mt-1.5 space-y-1.5' : [LINE, 'pt-3 before:h-3']">
      <li v-for="{ user, runs, drawnUnder, otherTeams } in shown" :key="user.auth_user_id" :class="!nested && [ITEM, drawnUnder && !runs.length ? MID.dashed : MID.card]">
        <AppSettingsTeamsChartCard
          v-if="drawnUnder && !runs.length"
          dashed
          :people="[user]"
          :subtitle="`Ekibi ${drawnUnder.name} altında`"
          :tone="chart.tone([user.auth_user_id])"
          :title="`${personName(user)} bu takımda da üye; sorumlusu olduğu takımlar ${drawnUnder.name} altında`"
          @click="chart.focus(user.auth_user_id)" />

        <template v-else>
          <AppSettingsTeamsChartCard
            :people="[user]"
            :tone="chart.tone([user.auth_user_id])"
            :aria-pressed="chart.focusId.value === user.auth_user_id"
            @click="chart.focus(user.auth_user_id)">
            <span
              v-if="otherTeams.length"
              :title="`Ayrıca: ${otherTeams.join(', ')}`"
              class="h-4 shrink-0 rounded-[0.3125rem] bg-black/6 px-1 text-[0.625rem]/4 font-semibold text-black/50">
              +{{ otherTeams.length }}
            </span>
          </AppSettingsTeamsChartCard>

          <template v-if="runs.length">
            <ul :class="[LINE, 'pt-1.5 before:h-1.5']">
              <li v-for="sub in runs" :key="sub.id" :data-team="sub.id" :class="[ITEM, runsOpen(user, runs) ? MID.title : MID.row]">
                <button
                  v-if="!runsOpen(user, runs)"
                  type="button"
                  class="flex h-6.5 w-full cursor-pointer items-center gap-1.5 rounded-lg bg-white px-2 text-[0.71875rem] text-black/75 shadow-[0_0_0_0.5px_rgb(0_0_0/0.1)]"
                  :class="faded(sub) && 'opacity-30'"
                  @click="toggleRuns(user)">
                  <span class="min-w-0 flex-1 truncate text-left">{{ sub.name }}</span>
                  <span class="text-[0.65625rem] font-semibold text-black/40">{{ sub.members.length }}</span>
                  <UiSystemIcon name="chevron.down" weight="medium" class="size-2 text-black/40" />
                </button>
                <template v-else>
                  <button
                    type="button"
                    class="flex h-5 w-full cursor-pointer items-center gap-1.5 text-[0.65625rem] font-semibold text-black/55"
                    :class="faded(sub) && 'opacity-30'"
                    @click="chart.select(sub.id)">
                    <span class="min-w-0 flex-1 truncate text-left">{{ sub.name }}</span>
                    <span class="text-black/40">{{ sub.members.length }}</span>
                  </button>
                  <AppSettingsTeamsChartMembers :team="sub" nested />
                </template>
              </li>
            </ul>
            <button v-if="runsOpen(user, runs) && !runsForced(user, runs)" type="button" class="ml-5.5" :class="FOLD" @click="toggleRuns(user)">Daralt</button>
          </template>
        </template>
      </li>
    </ul>

    <button v-if="folds" type="button" :class="[FOLD, !nested && 'ml-5.5']" :aria-expanded="showAll" @click="showAll = !showAll">
      {{ showAll ? "Daralt" : `+${rows.all.length - shown.length} kişi` }}
    </button>
  </div>
</template>
