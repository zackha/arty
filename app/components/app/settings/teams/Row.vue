<script setup lang="ts">
defineProps<{
  showBorder: boolean;
  team: WorkspaceTeam;
}>();

defineEmits<{
  (e: "select", team: WorkspaceTeam): void;
}>();
</script>

<template>
  <button
    type="button"
    class="grid w-full cursor-pointer grid-cols-[1.2fr_2fr_1.2fr] items-start px-4 py-3.5 text-left transition hover:bg-black/3"
    :class="{ 'border-t border-black/5': showBorder }"
    @click="$emit('select', team)">
    <div class="min-w-0 pr-4">
      <div class="truncate font-medium">{{ team.name }}</div>
      <div class="text-muted truncate text-xs">{{ team.members.length }} üye</div>
    </div>

    <div class="flex min-w-0 flex-wrap gap-1.5">
      <span
        v-for="member in team.members"
        :key="`member-${member.auth_user_id}`"
        class="truncate rounded-full border border-black/6 bg-black/3 px-2 py-0.5 text-[11px] text-black/55">
        {{ member.first_name }} {{ member.last_name }}
      </span>
      <span v-if="!team.members.length" class="text-muted text-xs">—</span>
    </div>

    <div class="flex min-w-0 flex-wrap justify-end gap-1.5 text-right">
      <span
        v-for="supervisor in team.supervisors"
        :key="`supervisor-${supervisor.auth_user_id}`"
        class="truncate rounded-full border border-black/6 bg-black/6 px-2 py-0.5 text-[11px] font-medium text-black/60">
        {{ supervisor.first_name }} {{ supervisor.last_name }}
      </span>
      <span v-if="!team.supervisors.length" class="text-muted text-xs">—</span>
    </div>
  </button>
</template>
