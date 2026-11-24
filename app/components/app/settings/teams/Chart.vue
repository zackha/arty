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

const choose = (userId: string | undefined) => {
  focusId.value = userId;
  teamId.value = "";
};

// A card chooses its person, or lets them go when they're chosen already
const focus = (userId: string) => choose(focusId.value === userId ? undefined : userId);

const select = (id: string) => {
  teamId.value = id;
  focusId.value = undefined;
};

const tone = (userIds: string[]): ChartTone | undefined => {
  const lit = highlight.value;
  if (!lit) return undefined;
  if (userIds.some((id) => lit.strong.has(id))) return "strong";
  return userIds.some((id) => lit.ring.has(id)) ? "ring" : "dim";
};

provide(ORG_CHART, {
  tree,
  focusId: computed(() => focused.value?.auth_user_id),
  tone,
  forced: (team) => team.id === chosenTeam.value?.id || team.members.some((user) => user.auth_user_id === focused.value?.auth_user_id),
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
  if (found.user) choose(found.user.auth_user_id);
  else if (found.team) select(found.team.id);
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
  focusId.value = undefined;
  teamId.value = "";
  zoom.value = 1;
  await nextTick();
  if (canvas.value) canvas.value.scrollLeft = (canvas.value.scrollWidth - canvas.value.clientWidth) / 2;
});

// One line each column hangs from, and the drop to its card
const COLUMN =
  "relative px-1.5 pt-7 before:absolute before:top-0 before:left-0 before:h-[1.5px] before:w-1/2 before:bg-(--chart-line) first:before:hidden after:absolute after:top-0 after:right-0 after:h-[1.5px] after:w-1/2 after:bg-(--chart-line) last:after:hidden";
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
        :style="{ '--title-strip': `${titleStrip}px`, '--chart-line': highlight ? 'rgb(0 0 0 / 0.07)' : 'rgb(0 0 0 / 0.2)' }">
        <header class="relative flex h-13 shrink-0 items-center gap-3 bg-white/85 px-3 shadow-[inset_0_-0.5px_0_rgb(0_0_0/0.1)] backdrop-blur-xl">
          <AppSettingsSharedCloseButton aria-label="Şemayı kapat" @click="open = false" />
          <h2 class="font-semibold">Organizasyon şeması</h2>
          <p class="truncate text-xs text-black/50 max-xl:hidden">{{ organization?.name }} · {{ activeUsers.length }} kişi · {{ teams.length }} takım</p>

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
              base: 'h-7.5 rounded-[0.5625rem] bg-black/5.5 ps-8 pe-3 text-[0.8125rem] text-black/85 placeholder:text-black/40 focus:bg-white focus:shadow-[0_0_0_0.5px_rgb(0_0_0/0.16),0_0_0_3.5px_rgb(43_127_255/0.45)]',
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

          <div class="ml-auto flex shrink-0 items-center gap-2 text-[0.8125rem] text-black/80">
            <div class="flex h-7 items-center rounded-lg bg-black/5.5">
              <button
                type="button"
                class="grid h-full w-7.5 cursor-pointer place-items-center disabled:cursor-default disabled:opacity-40"
                aria-label="Uzaklaştır"
                :disabled="zoom <= ZOOM_MIN"
                @click="zoomTo(zoom - 0.1)">
                <UiSystemIcon name="minus" weight="medium" class="size-2.75" />
              </button>
              <button type="button" class="h-full min-w-11 cursor-pointer font-medium tabular-nums" aria-label="Gerçek boyut" @click="zoom = 1">
                {{ Math.round(zoom * 100) }}%
              </button>
              <button
                type="button"
                class="grid h-full w-7.5 cursor-pointer place-items-center disabled:cursor-default disabled:opacity-40"
                aria-label="Yakınlaştır"
                :disabled="zoom >= ZOOM_MAX"
                @click="zoomTo(zoom + 0.1)">
                <UiSystemIcon name="plus" weight="medium" class="size-2.75" />
              </button>
            </div>
            <button type="button" class="h-7 cursor-pointer rounded-lg bg-black/5.5 px-2.75 font-medium active:bg-black/10" @click="fit">Sığdır</button>
          </div>
        </header>

        <div ref="canvas" class="min-h-0 flex-1 overflow-auto">
          <div class="flex w-max min-w-full justify-center">
            <div ref="chartBody" class="px-9 pt-10 pb-60" :style="{ zoom }">
              <div v-if="tree.root" class="relative mx-auto w-max rounded-[1.125rem] bg-black/3.5 px-3 pt-3 pb-7">
                <button type="button" class="absolute -top-2 left-3" :class="CHART_LABEL" @click="select(tree.root.id)">
                  {{ tree.root.name }}
                </button>
                <div class="flex gap-3">
                  <AppSettingsTeamsChartCard
                    v-for="user in tree.root.supervisors"
                    :key="user.auth_user_id"
                    head
                    class="w-37.5!"
                    :people="[user]"
                    :tone="tone([user.auth_user_id])"
                    :aria-pressed="focused?.auth_user_id === user.auth_user_id"
                    @click="focus(user.auth_user_id)" />
                  <AppSettingsTeamsChartCard
                    v-if="!tree.root.supervisors.length"
                    head
                    class="w-37.5!"
                    :people="[]"
                    subtitle="Takımı aç ve sorumlu ekle"
                    @click="select(tree.root.id)" />
                </div>
                <p class="absolute inset-x-0 bottom-1.5 text-center text-[0.6875rem] text-black/45">{{ tree.root.members.length }} üye · herkes bu takımda</p>
              </div>

              <template v-if="tree.top.length">
                <span v-if="tree.root" class="mx-auto block h-5.5 w-[1.5px] bg-(--chart-line)" />
                <div class="flex justify-center">
                  <div v-for="team in tree.top" :key="team.id" :class="COLUMN">
                    <span class="absolute top-0 left-1/2 h-7 w-[1.5px] -translate-x-1/2 bg-(--chart-line)" />
                    <AppSettingsTeamsChartTeam :team="team" />
                  </div>
                </div>
              </template>
            </div>
          </div>
        </div>

        <AppSettingsTeamsChartPanel v-if="focused || chosenTeam" class="absolute right-5 bottom-5" :user="focused" :team="chosenTeam" @open="openSheet" @close="select('')" />
        <p v-else class="absolute right-5 bottom-5 squircle-xl bg-white/90 px-3.5 py-2.5 text-[0.8125rem] text-black/55 shadow-[0_0_0_0.5px_rgb(0_0_0/0.08)]">
          Bir kişiye ya da takım adına tıkla.
        </p>
      </div>

      <AppSettingsUsersSheet v-model:open="userSheetOpen" :user-id="focused?.auth_user_id ?? null" />
      <AppSettingsTeamsSheet v-model:open="teamSheetOpen" :team-id="chosenTeam?.id ?? null" />
    </template>
  </UModal>
</template>
