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

// One line down the left (its first stretch from the list's top), and a rounded branch from it to each item's middle;
// the line stops at the last branch. Each kind of item (`KIND`) says where its branch turns off (`--turn`) and how far
// below the next item sits. The way down to a lit item is blue (`lines`).
const LINE = "relative ps-7 before:absolute before:top-0 before:left-3.5 before:w-[1.5px] before:-translate-x-1/2 before:bg-(--lead)";
const ITEM =
  "relative last:pb-0 before:absolute before:top-0 before:-left-3.5 before:h-full before:w-[1.5px] before:-translate-x-1/2 before:bg-(image:--spine) last:before:h-(--turn) after:absolute after:top-(--turn) after:-left-3.5 after:h-2.5 after:w-[calc(0.875rem+0.75px)] after:-translate-x-[0.75px] after:rounded-bl-[0.5625rem] after:border-b-[1.5px] after:border-l-[1.5px] after:border-(--branch)";
const KIND = { card: "pb-2 [--turn:1.125rem]", dashed: "pb-2 [--turn:1.25rem]", row: "pb-1.5 [--turn:0.375rem]", title: "pb-3 [--turn:0.1875rem]" };
const FOLD = "mt-2 h-6.5 cursor-pointer rounded-full bg-black/5.5 px-2.75 text-xs font-medium text-black/65 hover:bg-black/8";
const LIT = "rgb(48 128 255 / 0.55)";

const showAll = ref(false);
const openRuns = ref(new Set<string>());

const ids = (users: WorkspaceUser[]) => users.map((user) => user.auth_user_id);
const lit = (tone?: ChartTone) => tone === "strong" || tone === "ring";

// The line down to a list's items and their branches, blue down to the last lit item: above an item's branch the
// line is blue when it or one below lights up, below its branch when one below does
const lines = (tones: (ChartTone | undefined)[]) => {
  const down = (i: number) => (tones.slice(i).some(lit) ? LIT : "var(--chart-line)");
  return {
    lead: { "--lead": down(0) },
    items: tones.map((tone, i) => ({
      "--branch": lit(tone) ? LIT : "var(--chart-line)",
      "--spine": `linear-gradient(${down(i)} var(--turn), ${down(i + 1)} var(--turn))`,
    })),
  };
};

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

// The shown members with their lines: each one's own, and those of the teams they run here
const items = computed(() => {
  const own = lines(shown.value.map((row) => chart.tone([row.user.auth_user_id])));
  return { lead: own.lead, rows: shown.value.map((row, i) => ({ ...row, line: own.items[i], runLines: lines(row.runs.map((sub) => chart.tone(ids(sub.members)))) })) };
});

// A member's teams open by themselves for the person or team chosen in them
const runsForced = (user: WorkspaceUser, runs: WorkspaceTeam[]) => chart.focusId.value === user.auth_user_id || runs.some(chart.forced);
const runsOpen = (user: WorkspaceUser, runs: WorkspaceTeam[]) => openRuns.value.has(user.auth_user_id) || runsForced(user, runs);
const toggleRuns = (user: WorkspaceUser) => {
  if (!openRuns.value.delete(user.auth_user_id)) openRuns.value.add(user.auth_user_id);
};
// A team under its supervisor's card steps back with its members (its supervisor is the card above)
const runFaded = (team: WorkspaceTeam) => chart.tone(ids(team.members)) === "dim" && !chart.forced(team);
</script>

<template>
  <div v-if="rows.all.length">
    <ul :class="nested ? 'mt-1 space-y-2' : [LINE, 'pt-3 before:h-3']" :style="nested ? undefined : items.lead">
      <li
        v-for="{ user, runs, drawnUnder, otherTeams, line, runLines } in items.rows"
        :key="user.auth_user_id"
        :class="!nested && [ITEM, drawnUnder && !runs.length ? KIND.dashed : KIND.card]"
        :style="nested ? undefined : line">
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
            :others="otherTeams"
            :tone="chart.tone([user.auth_user_id])"
            :aria-pressed="chart.focusId.value === user.auth_user_id"
            @click="chart.focus(user.auth_user_id)" />

          <template v-if="runs.length">
            <ul :class="[LINE, 'pt-2 before:h-2']" :style="runLines.lead">
              <li v-for="(sub, j) in runs" :key="sub.id" :data-team="sub.id" :class="[ITEM, runsOpen(user, runs) ? KIND.title : KIND.row]" :style="runLines.items[j]">
                <button
                  v-if="!runsOpen(user, runs)"
                  type="button"
                  class="relative flex h-7.5 w-full cursor-pointer items-center gap-1.75 rounded-[0.625rem] bg-white px-2.5 text-xs font-medium shadow-[0_0_0_0.5px_rgb(0_0_0/0.09)] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] hover:after:bg-black/3.5"
                  :class="runFaded(sub) && 'opacity-35'"
                  @click="toggleRuns(user)">
                  <span class="min-w-0 flex-1 truncate text-left">{{ sub.name }}</span>
                  <span class="text-[0.6875rem] font-normal text-black/40 tabular-nums">{{ sub.members.length }}</span>
                  <UiSystemIcon name="chevron.down" weight="medium" class="size-2.25 text-black/35" />
                </button>
                <template v-else>
                  <button
                    type="button"
                    class="flex h-6 w-full cursor-pointer items-center gap-1.75 px-2.5 text-[0.6875rem] font-medium"
                    :class="[chart.teamId.value === sub.id ? 'text-blue-600' : 'text-black/60', runFaded(sub) && 'opacity-40']"
                    @click="chart.select(sub.id)">
                    <span class="min-w-0 flex-1 truncate text-left">{{ sub.name }}</span>
                    <span class="font-normal text-black/40 tabular-nums">{{ sub.members.length }}</span>
                  </button>
                  <AppSettingsTeamsChartMembers :team="sub" nested />
                </template>
              </li>
            </ul>
            <button v-if="runsOpen(user, runs) && !runsForced(user, runs)" type="button" class="ml-7" :class="FOLD" @click="toggleRuns(user)">Daralt</button>
          </template>
        </template>
      </li>
    </ul>

    <button v-if="folds" type="button" :class="[FOLD, !nested && 'ml-7']" :aria-expanded="showAll" @click="showAll = !showAll">
      {{ showAll ? "Daralt" : `+${rows.all.length - shown.length} kişi` }}
    </button>
  </div>
</template>
