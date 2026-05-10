<script setup lang="ts">
defineProps<{ teams: WorkspaceTeam[] }>();

defineEmits<{
  (e: "select", team: WorkspaceTeam): void;
}>();
</script>

<template>
  <div class="rounded-2xl border border-black/5 bg-black/5">
    <div class="grid grid-cols-[2.2fr_1.4fr] px-6 pt-2 font-medium text-black/50">
      <div>Takım</div>
      <div class="text-right">Üyeler</div>
    </div>
    <div class="m-2 divide-y divide-black/5 overflow-hidden rounded-xl bg-white shadow">
      <AppSettingsTeamsRow v-for="team in teams" :key="team.id" :team="team" @select="$emit('select', $event)" />
    </div>
  </div>
</template>
