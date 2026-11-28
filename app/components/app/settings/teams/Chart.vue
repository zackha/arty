<script setup lang="ts">
// The organization as its teams draw it, in a window over Ayarlar (Takımlar › Şemayı aç…): the default team's
// supervisors at the top, every other team hanging below (teamTree). Choosing a person lights up whose tickets they see,
// by the rule list_tickets applies; choosing a team lights up its people. Both open in their own sheets from the corner
// panel, and the chart follows what changes there. The window keeps Ayarlar's margin, and in the desktop app as much
// again as the title strip, so the window's own buttons (macOS traffic lights, Windows' controls) stay clear.
// squircle-2xl! outranks the rounded-2xl app.config gives every modal: tailwind-merge doesn't know they collide.
const open = defineModel<boolean>("open", { required: true });

const { organization, activeUsers, teams } = useWorkspace();
const { titleStrip } = useDesktopPlatform();

const focusId = ref<string>();
const teamId = ref("");
const userSheetOpen = ref(false);
const teamSheetOpen = ref(false);
const canvas = useTemplateRef("canvas");

const tree = computed(() => teamTree(teams.value));
// What's chosen, while it still exists (a sheet may remove it)
const focused = computed(() => activeUsers.value.find((user) => user.auth_user_id === focusId.value) ?? null);
const chosenTeam = computed(() => (focused.value ? null : (teams.value.find((team) => team.id === teamId.value) ?? null)));

const idSet = (users: WorkspaceUser[]) => new Set(users.map((user) => user.auth_user_id));
const highlight = computed(() => {
  if (focused.value) {
    const ring = supervisedUserIds(teams.value, focused.value.auth_user_id);
    ring.delete(focused.value.auth_user_id);
    return { strong: idSet([focused.value]), ring };
  }
  if (chosenTeam.value) return { strong: idSet(chosenTeam.value.supervisors), ring: idSet(chosenTeam.value.members) };
  return null;
});

// One person or one team is chosen at a time; nothing when both are left out
const choose = (userId?: string, id = "") => {
  focusId.value = userId;
  teamId.value = id;
};

// A card chooses its person or team, or lets them go when they're chosen already
const focus = (userId: string) => choose(focusId.value === userId ? undefined : userId);
const select = (id: string) => choose(undefined, teamId.value === id ? "" : id);

const tone = (userIds: string[]): ChartTone | undefined => {
  const lit = highlight.value;
  if (!lit) return undefined;
  if (userIds.some((id) => lit.strong.has(id))) return "strong";
  return userIds.some((id) => lit.ring.has(id)) ? "ring" : "dim";
};

// Everyone is in the default team, so only choosing it opens it
const forced = (team: WorkspaceTeam) => team.id === chosenTeam.value?.id || (!team.is_default && team.members.some((user) => user.auth_user_id === focused.value?.auth_user_id));
const faded = (team: WorkspaceTeam) => tone(team.supervisors.map((user) => user.auth_user_id)) === "dim" && !forced(team);
// A team a member runs lights up with its own people, not the member whose card it hangs under
const lit = (team: WorkspaceTeam) => {
  const above = tree.value.hangsFrom(team.id)?.user.auth_user_id;
  return team.id === chosenTeam.value?.id || isLit(tone([...team.supervisors, ...team.members].map((user) => user.auth_user_id).filter((id) => id !== above)));
};

// A member's teams run to the right of their column, under the shorter columns there (ChartMembers): each row starts
// below the columns it passes under, and the chart grows by what runs past its last column. The page measures through
// the chart's zoom, so its pixels turn back into the chart's own.
const columns = useTemplateRef("columns");
const drops = ref<Record<string, number>>({});
const overhang = ref(0);

const arrange = () => {
  const row = columns.value;
  if (!row) return;
  const scale = row.getBoundingClientRect().width / row.offsetWidth || 1;
  const boxes = [...row.querySelectorAll("[data-column]")].map((column) => column.getBoundingClientRect());
  const next: Record<string, number> = {};
  for (const runs of row.querySelectorAll<HTMLElement>("[data-runs]")) {
    const own = runs.closest("[data-column]")!.getBoundingClientRect();
    const box = runs.getBoundingClientRect();
    const floor = Math.max(box.top, ...boxes.filter((column) => column.left > own.left && column.left < box.right).map((column) => column.bottom));
    next[runs.dataset.runs!] = Math.round((floor - box.top) / scale);
  }
  if (JSON.stringify(next) !== JSON.stringify(drops.value)) drops.value = next;
  overhang.value = Math.max(0, row.scrollWidth - row.clientWidth);
};

// Any column changing height may move a row, and a row changing width the overhang; a change of teams brings new ones
let observer: ResizeObserver | undefined;
watch(
  [columns, tree],
  ([row]) => {
    observer?.disconnect();
    if (!row) return;
    observer = new ResizeObserver(arrange);
    observer.observe(row);
    for (const element of row.querySelectorAll("[data-column], [data-runs]")) observer.observe(element);
  },
  { flush: "post" },
);
onBeforeUnmount(() => observer?.disconnect());

provide(ORG_CHART, {
  tree,
  focusId: computed(() => focused.value?.auth_user_id),
  teamId: computed(() => chosenTeam.value?.id),
  tone,
  forced,
  faded,
  lit,
  drop: (teamId, userId) => drops.value[`${teamId}:${userId}`] ?? 0,
  focus,
  select,
});

// The search finds people and teams; what's chosen comes into view once its card has opened. Its own value stays null,
// so the field empties after each choice (left undefined, the menu would keep the choice and show its name).
type Found = { label: string; user?: WorkspaceUser; team?: WorkspaceTeam };
const query = ref("");
const searchItems = computed<Found[]>(() => [...activeUsers.value.map((user) => ({ label: personName(user), user })), ...teams.value.map((team) => ({ label: team.name, team }))]);

const find = async (found: Found | null) => {
  if (!found) return;
  choose(found.user?.auth_user_id, found.team?.id);
  await nextTick();
  canvas.value?.querySelector(found.user ? '[aria-pressed="true"]' : `[data-team="${found.team?.id}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
};

// The chart's own zoom (the panel and toolbar keep their size); Sığdır fits its width to the window
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 1.5;
const zoom = ref(1);
const chartBody = useTemplateRef("chartBody");

const zoomTo = (value: number) => (zoom.value = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(value * 10) / 10)));

const fit = async () => {
  zoom.value = 1;
  await nextTick();
  if (!canvas.value || !chartBody.value) return;
  zoom.value = Math.max(ZOOM_MIN, Math.min(1, canvas.value.clientWidth / chartBody.value.scrollWidth));
};

const openSheet = () => {
  if (focused.value) userSheetOpen.value = true;
  else teamSheetOpen.value = true;
};

// Every opening starts from the whole chart at its real size, its top in the middle of a chart wider than the screen
watch(open, async (isOpen) => {
  if (!isOpen) return;
  choose();
  zoom.value = 1;
  await nextTick();
  if (canvas.value) canvas.value.scrollLeft = (canvas.value.scrollWidth - canvas.value.clientWidth) / 2;
});
</script>

<template>
  <UModal
    v-model:open="open"
    title="Organizasyon şeması"
    description="Takımlar, sorumlular ve kimin kimin taleplerini gördüğü"
    :ui="{ content: 'max-h-none w-[calc(100vw-3rem)] max-w-none divide-y-0 bg-desert-storm-50 squircle-2xl! sm:max-h-none' }">
    <template #content>
      <div
        class="relative flex h-[calc(100dvh-3rem-2*var(--title-strip))] flex-col"
        :style="{
          '--title-strip': `${titleStrip}px`,
          '--chart-line-full': 'rgb(0 0 0 / 0.14)',
          '--chart-line': highlight ? 'rgb(0 0 0 / 0.06)' : 'var(--chart-line-full)',
          '--chart-lit': 'rgb(48 128 255 / 0.55)',
        }">
        <header class="relative flex h-13 shrink-0 items-center gap-3 bg-white/78 px-3 shadow-[inset_0_-0.5px_0_rgb(0_0_0/0.1)] backdrop-blur-xl backdrop-saturate-180">
          <AppSettingsSharedCloseButton aria-label="Şemayı kapat" @click="open = false" />
          <div class="min-w-0 leading-3.75">
            <h2 class="text-[0.8125rem] font-semibold tracking-[-0.005em]">Organizasyon şeması</h2>
            <p class="truncate text-[0.6875rem] text-black/45">{{ organization?.name }} · {{ activeUsers.length }} kişi · {{ teams.length }} takım</p>
          </div>

          <UInputMenu
            v-model:search-term="query"
            :model-value="null"
            :model-modifiers="{ nullable: true }"
            :items="searchItems"
            placeholder="Kişi ya da takım ara"
            aria-label="Kişi ya da takım ara"
            variant="none"
            class="absolute left-1/2 w-80 -translate-x-1/2"
            :ui="{
              base: 'h-7.5 rounded-full bg-black/5.5 ps-7.75 pe-3 text-[0.8125rem] text-black/85 placeholder:text-black/40 focus:bg-white focus:shadow-[0_0_0_0.5px_rgb(0_0_0/0.16),0_0_0_3.5px_rgb(43_127_255/0.45)]',
              leading: 'ps-2.75',
              trailing: 'hidden',
              content: SETTINGS_MENU_UI.content,
              group: SETTINGS_MENU_UI.group,
              item: `${SETTINGS_MENU_UI.item} h-7 gap-2 ps-1.5 pe-3`,
              itemTrailingIcon: 'hidden',
              empty: 'text-sm text-black/50',
            }"
            @update:model-value="find">
            <template #leading>
              <UiSystemIcon name="magnifyingglass" weight="medium" class="size-3.25 text-black/40" />
            </template>
            <template #item-leading="{ item }">
              <UiAvatar v-if="item.user" :user="item.user" size="2xs" />
              <UiAvatar v-else :name="item.label" size="2xs" class="squircle-[0.3125rem]! *:[corner-shape:inherit] after:[corner-shape:inherit]" />
            </template>
            <template #item-trailing="{ item }">
              <span v-if="item.team" class="text-xs text-black/40 group-data-highlighted:text-white/80">Takım</span>
            </template>
            <template #empty>Sonuç yok</template>
          </UInputMenu>

          <div class="ml-auto flex shrink-0 items-center gap-2 text-xs text-black/70">
            <div class="flex h-7.5 items-center rounded-full bg-black/5.5">
              <button
                type="button"
                class="grid h-full w-8 cursor-pointer place-items-center rounded-full hover:bg-black/5 disabled:cursor-default disabled:opacity-40"
                aria-label="Uzaklaştır"
                :disabled="zoom <= ZOOM_MIN"
                @click="zoomTo(zoom - 0.1)">
                <UiSystemIcon name="minus" weight="medium" class="size-2.75" />
              </button>
              <button type="button" class="h-full min-w-11 cursor-pointer rounded-lg font-medium tabular-nums hover:bg-black/5" aria-label="Gerçek boyut" @click="zoom = 1">
                {{ Math.round(zoom * 100) }}%
              </button>
              <button
                type="button"
                class="grid h-full w-8 cursor-pointer place-items-center rounded-full hover:bg-black/5 disabled:cursor-default disabled:opacity-40"
                aria-label="Yakınlaştır"
                :disabled="zoom >= ZOOM_MAX"
                @click="zoomTo(zoom + 0.1)">
                <UiSystemIcon name="plus" weight="medium" class="size-2.75" />
              </button>
            </div>
            <button type="button" class="h-7.5 cursor-pointer rounded-full bg-black/5.5 px-3.25 font-medium text-black/75 hover:bg-black/8" @click="fit">Sığdır</button>
          </div>
        </header>

        <div
          ref="canvas"
          class="min-h-0 flex-1 overflow-auto bg-[radial-gradient(rgb(0_0_0/0.075)_1px,transparent_1.2px)] bg-size-[1.25rem_1.25rem] bg-local bg-position-[0_0.5rem]">
          <div class="flex w-max min-w-full justify-center">
            <div ref="chartBody" class="ps-9 pe-[calc(--spacing(9)+var(--overhang))] pt-9 pb-60" :style="{ zoom, '--overhang': `${overhang}px` }">
              <div v-if="tree.root" class="relative mx-auto w-max rounded-[1.375rem] bg-black/3.5 px-3.5 pt-4.5 pb-3.5">
                <AppSettingsTeamsChartLabel :team="tree.root" class="absolute -top-2.5 left-1/2 -translate-x-1/2" />
                <div class="flex gap-2.5">
                  <AppSettingsTeamsChartCard
                    v-for="user in tree.root.supervisors"
                    :key="user.auth_user_id"
                    class="w-52.5!"
                    :people="[user]"
                    :tone="tone([user.auth_user_id])"
                    :aria-pressed="focused?.auth_user_id === user.auth_user_id"
                    @click="focus(user.auth_user_id)" />
                  <AppSettingsTeamsChartCard v-if="!tree.root.supervisors.length" class="w-52.5!" :people="[]" subtitle="Takımı aç ve sorumlu ekle" @click="select(tree.root.id)" />
                </div>
              </div>

              <template v-if="tree.top.length">
                <span v-if="tree.root" class="mx-auto block h-5.5 w-0 border-l-[1.5px] border-(--chart-line)" />
                <div ref="columns" class="flex items-start justify-center">
                  <AppSettingsTeamsChartTeam
                    v-for="(team, i) in tree.top"
                    :key="team.id"
                    :team="team"
                    :turn="tree.top.length < 2 ? undefined : i === 0 ? 'start' : i === tree.top.length - 1 ? 'end' : undefined" />
                </div>
              </template>
            </div>
          </div>
        </div>

        <AppSettingsTeamsChartPanel v-if="focused || chosenTeam" class="absolute right-4 bottom-4" :user="focused" :team="chosenTeam" @open="openSheet" @close="choose()" />
        <p
          v-else
          class="absolute bottom-4.5 left-1/2 flex h-8.5 -translate-x-1/2 items-center gap-1.75 rounded-full bg-white/78 px-3.5 text-[0.78125rem] whitespace-nowrap text-black/60 shadow-[0_0_0_0.5px_rgb(0_0_0/0.1),0_8px_24px_rgb(0_0_0/0.08)] backdrop-blur-2xl backdrop-saturate-180">
          <UiSystemIcon name="pointer.arrow.rays" weight="medium" class="size-3.25" />
          Ayrıntısı için bir kişiye ya da takıma tıkla
        </p>
      </div>

      <AppSettingsUsersSheet v-model:open="userSheetOpen" :user-id="focused?.auth_user_id ?? null" />
      <AppSettingsTeamsSheet v-model:open="teamSheetOpen" :team-id="chosenTeam?.id ?? null" />
    </template>
  </UModal>
</template>
