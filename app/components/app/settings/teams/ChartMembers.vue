<script setup lang="ts">
// A team's members on the chart, one card each, hanging off a line from the team's head. Those whose own teams hang here
// come first, those teams standing side by side under their card as the teams under the default team do, running on to
// the right below the shorter columns there (the chart works out how far down, `drop`); one whose teams hang under
// another team shows as a dashed card saying where. More than five fold to the first four. `nested` lists a team in such
// a row: no line of its own, the cards under the team's name.
const props = defineProps<{ team: WorkspaceTeam; nested?: boolean }>();

const chart = inject(ORG_CHART)!;
const { teams } = useWorkspace();

const LIMIT = 5;
const FOLDED = 4;

// One line down the left (its first stretch from the list's top), and a rounded branch from it to each card's middle;
// the line stops at the last branch. Each kind of card (`KIND`) says where its branch turns off (`--turn`). The way down
// to a lit card is blue (`lines`).
const LINE = "relative ps-7 before:absolute before:top-0 before:left-3.5 before:w-[1.5px] before:-translate-x-1/2 before:bg-(--lead)";
const ITEM =
  "relative pb-2 last:pb-0 before:absolute before:top-0 before:-left-3.5 before:h-full before:w-[1.5px] before:-translate-x-1/2 before:bg-(image:--spine) last:before:h-(--turn) after:absolute after:top-(--turn) after:-left-3.5 after:h-2.5 after:w-[calc(0.875rem+0.75px)] after:-translate-x-[0.75px] after:rounded-bl-[0.5625rem] after:border-b-[1.5px] after:border-l-[1.5px] after:border-(--branch)";
const KIND = { card: "[--turn:1.125rem]", dashed: "[--turn:1.25rem]" };
// The line from a card's middle down to the row of teams it runs: room for the line across when there are several
// (`--across`), and as much again as the row moves down (`--drop`)
const RUNS =
  "relative w-max pt-[calc(var(--across)+var(--drop))] before:absolute before:top-0 before:left-22.75 before:h-[calc(var(--across)+var(--drop))] before:w-0 before:-translate-x-1/2 before:border-l-[1.5px] before:border-(--down)";
const FOLD = "mt-2 h-6.5 cursor-pointer rounded-full bg-black/5.5 px-2.75 text-xs font-medium text-black/65 hover:bg-black/8";

const showAll = ref(false);

const ids = (users: WorkspaceUser[]) => users.map((user) => user.auth_user_id);
const color = (on: boolean) => (on ? "var(--chart-lit)" : "var(--chart-line)");

// The line down to a list's cards and their branches, blue down to the last lit card: above a card's branch the line is
// blue when it or one below lights up, below its branch when one below does
const lines = (tones: (ChartTone | undefined)[]) => {
  const down = (i: number) => color(tones.slice(i).some(isLit));
  return {
    lead: { "--lead": down(0) },
    items: tones.map((tone, i) => ({ "--branch": color(isLit(tone)), "--spine": `linear-gradient(${down(i)} var(--turn), ${down(i + 1)} var(--turn))` })),
  };
};

// The lines to a row of teams: down from the card, then across, blue as far as the last team that lights up
const runLines = (user: WorkspaceUser, runs: WorkspaceTeam[]) => {
  const last = runs.findLastIndex(chart.lit);
  return {
    down: { "--down": color(last >= 0), "--drop": `${chart.drop(props.team.id, user.auth_user_id)}px`, "--across": runs.length > 1 ? "1.125rem" : "0rem" },
    across: runs.map((_, i) => ({ "--bus-in": color(i <= last), "--bus-out": color(i < last) })),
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

// The shown members with their lines: each one's own, and those to the teams they run here
const items = computed(() => {
  const own = lines(shown.value.map((row) => chart.tone([row.user.auth_user_id])));
  return { lead: own.lead, rows: shown.value.map((row, i) => ({ ...row, line: own.items[i], runLines: runLines(row.user, row.runs) })) };
});
</script>

<template>
  <div v-if="rows.all.length">
    <ul :class="nested ? 'space-y-2' : [LINE, 'pt-3 before:h-3']" :style="nested ? undefined : items.lead">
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

          <div v-if="runs.length" :class="RUNS" :style="runLines.down" :data-runs="`${team.id}:${user.auth_user_id}`">
            <div class="-ms-1.75 flex">
              <AppSettingsTeamsChartTeam
                v-for="(sub, i) in runs"
                :key="sub.id"
                :team="sub"
                nested
                :turn="i > 0 && i === runs.length - 1 ? 'end' : undefined"
                :style="runLines.across[i]" />
            </div>
          </div>
        </template>
      </li>
    </ul>

    <button v-if="folds" type="button" :class="[FOLD, !nested && 'ml-7']" :aria-expanded="showAll" @click="showAll = !showAll">
      {{ showAll ? "Daralt" : `+${rows.all.length - shown.length} kişi` }}
    </button>
  </div>
</template>
