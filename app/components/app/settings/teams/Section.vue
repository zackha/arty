<script setup lang="ts">
import AppSettingsTeamForm from "./Form.vue";
import AppSettingsTeamsTable from "./Table.vue";

const { teams } = useWorkspace();

const formMode = ref<"create" | "edit" | null>(null);
const selectedTeam = ref<WorkspaceTeam | null>(null);

const openCreate = () => {
  selectedTeam.value = null;
  formMode.value = "create";
};

const openEdit = (team: WorkspaceTeam) => {
  selectedTeam.value = team;
  formMode.value = "edit";
};

const closeForm = () => {
  formMode.value = null;
  selectedTeam.value = null;
};
</script>

<template>
  <Transition name="page" mode="out-in">
    <AppSettingsTeamForm v-if="formMode" :team="selectedTeam" @back="closeForm" />

    <section v-else class="space-y-6">
      <header class="flex items-start justify-between">
        <div class="flex items-center gap-2">
          <p class="text-base font-medium">Takımlar</p>
          <div class="rounded-md border border-black/5 bg-black/5 px-1.5 font-medium">{{ teams.length }}</div>
        </div>

        <button
          type="button"
          class="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-black px-3 py-2 text-xs font-semibold text-white transition hover:bg-black/70"
          @click="openCreate">
          <UiSystemIcon name="plus" weight="medium" class="size-3 text-white/60" />
          Takım oluştur
        </button>
      </header>

      <div v-if="!teams.length" class="flex h-115 flex-col items-center justify-center gap-2 text-black/45">
        <UiSystemIcon name="peoplegroup" weight="medium" class="size-10" />
        <span class="font-semibold">Henüz takım yok</span>
      </div>

      <AppSettingsTeamsTable v-else @select="openEdit" />
    </section>
  </Transition>
</template>
