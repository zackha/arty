<script setup lang="ts">
const { teams } = useWorkspace();

const teamOpen = ref(false);
const selectedTeam = ref<WorkspaceTeam | null>(null);

const openCreate = () => {
  selectedTeam.value = null;
  teamOpen.value = true;
};

const openEdit = (team: WorkspaceTeam) => {
  selectedTeam.value = team;
  teamOpen.value = true;
};

const updateOpen = (value: boolean) => {
  teamOpen.value = value;
  if (!value) selectedTeam.value = null;
};
</script>

<template>
  <section class="space-y-6">
    <header class="flex items-start justify-between">
      <div class="flex items-center gap-2">
        <p class="text-base font-medium">Takımlar</p>
        <div class="rounded-md border border-black/5 bg-black/5 px-1.5 font-medium">{{ teams.length }}</div>
      </div>

      <div
        @click="openCreate"
        class="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-black px-3 py-2 text-xs font-semibold text-white transition hover:bg-black/70">
        <UiSystemIcon name="plus" weight="medium" class="size-3 text-white/60" />
        Takım oluştur
      </div>
    </header>

    <div v-if="!teams.length" class="flex h-115 flex-col items-center justify-center gap-2 text-black/45">
      <UiSystemIcon name="peoplegroup" weight="medium" class="size-10" />
      <span class="font-semibold">Henüz takım yok</span>
    </div>

    <AppSettingsTeamsTable v-else @select="openEdit" />

    <AppSettingsTeamDialog :model-value="teamOpen" :team="selectedTeam" @update:model-value="updateOpen" />
  </section>
</template>
