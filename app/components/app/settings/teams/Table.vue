<script setup lang="ts">
import AppSettingsTeamRow from "./Row.vue";

const { teams } = useWorkspace();

defineEmits<{
  (e: "select", team: WorkspaceTeam): void;
}>();
</script>

<template>
  <div class="rounded-2xl border border-black/5 bg-black/5">
    <div class="grid grid-cols-[1.2fr_2fr_1.2fr] px-6 pt-2 font-medium text-black/50">
      <div>Takım</div>
      <div>Üyeler</div>
      <div class="text-right">Sorumlular</div>
    </div>

    <div class="m-2 overflow-hidden rounded-xl bg-white shadow">
      <AppSettingsTeamRow v-for="team in teams" :key="team.id" :show-border="teams.indexOf(team) !== 0" :team="team" @select="$emit('select', $event)" />
    </div>
  </div>
</template>
