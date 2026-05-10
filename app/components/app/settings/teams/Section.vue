<script setup lang="ts">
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
    <AppSettingsTeamsForm v-if="formMode" :team="selectedTeam" @back="closeForm" />

    <section v-else class="space-y-6">
      <header class="flex items-start justify-between">
        <div class="flex items-center gap-2">
          <p class="text-base font-medium">Takımlar</p>
          <div class="rounded-md border border-black/5 bg-black/5 px-1.5 font-medium">{{ teams.length }}</div>
        </div>

        <button type="button" class="button gap-2.5 bg-blue-500 px-3.5" @click="openCreate">
          <UiSystemIcon name="plus" weight="medium" class="size-3.5 text-white" />
          Yeni Takım
        </button>
      </header>

      <div v-if="!teams.length" class="flex h-115 flex-col items-center justify-center gap-2 text-black/45">
        <UiSystemIcon name="peoplegroup" weight="medium" class="size-10" />
        <span class="font-semibold">Henüz takım yok</span>
      </div>

      <AppSettingsTeamsTable v-else :teams="teams" @select="openEdit" />

      <p class="flex items-start gap-1.5 text-xs text-black/45">
        <UIcon name="i-akar-icons-light-bulb" class="mt-px size-3.5 shrink-0" />
        <span
          ><span class="font-medium text-black/60">Sorumlu</span> tüm takım taleplerini görür ve e-posta alır. <span class="font-medium text-black/60">Üye</span> yalnızca kendi
          taleplerini görür.</span
        >
      </p>
    </section>
  </Transition>
</template>
