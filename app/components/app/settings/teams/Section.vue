<script setup lang="ts">
// The organization's teams, one row each with who is responsible and how many are in it; a sheet to change one or make
// a new one (Takım ekle…), and the chart of them all (Şemayı aç…).
const { teams } = useWorkspace();

const chartOpen = ref(false);
const sheetOpen = ref(false);
const sheetTeamId = ref<string | null>(null);

const openSheet = (teamId: string | null) => {
  sheetTeamId.value = teamId;
  sheetOpen.value = true;
};

const summary = (team: WorkspaceTeam) => {
  const people = `${team.members.length + team.supervisors.length} kişi`;
  return team.supervisors.length ? `Sorumlu: ${team.supervisors.map(personName).join(", ")} · ${people}` : `Sorumlu yok · ${people}`;
};
</script>

<template>
  <AppSettingsSharedPane>
    <AppSettingsSharedGroup
      v-if="teams.length"
      footer="Sorumlu takımın ve altındaki takımların taleplerini görür, e-postayı yalnızca kendi takımı için alır. Üye yalnızca kendi taleplerini görür.">
      <AppSettingsSharedRow v-for="team in teams" :key="team.id" as="button" size="tall" :label="team.name" :description="summary(team)" @click="openSheet(team.id)">
        <template #icon>
          <UiAvatar :name="team.name" size="md" class="squircle-lg! *:[corner-shape:inherit] after:[corner-shape:inherit]" />
        </template>
        <UiSystemIcon name="info.circle" weight="medium" class="size-4.25 shrink-0 text-black/50" />
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>

    <AppSettingsSharedActions>
      <button v-if="teams.length" type="button" class="push-button" @click="chartOpen = true">Şemayı aç…</button>
      <button type="button" class="push-button" @click="openSheet(null)">Takım ekle…</button>
    </AppSettingsSharedActions>

    <AppSettingsTeamsSheet v-model:open="sheetOpen" :team-id="sheetTeamId" />
    <AppSettingsTeamsChart v-model:open="chartOpen" />
  </AppSettingsSharedPane>
</template>
