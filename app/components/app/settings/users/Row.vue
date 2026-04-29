<script setup lang="ts">
const props = defineProps<{
  user: WorkspaceUser;
}>();

defineEmits<{
  (e: "edit", userId: string): void;
}>();

const { teams } = useWorkspace();

const userTeams = computed(() =>
  teams.value.filter(
    (team) =>
      !team.is_default &&
      (team.members.some((member) => member.auth_user_id === props.user.auth_user_id) ||
        team.supervisors.some((supervisor) => supervisor.auth_user_id === props.user.auth_user_id)),
  ),
);
</script>

<template>
  <button
    type="button"
    class="grid w-full cursor-pointer grid-cols-[2.2fr_1.4fr] items-center justify-between px-4 py-3.5 text-left transition hover:bg-black/3"
    @click="$emit('edit', user.auth_user_id)">
    <div class="flex min-w-0 items-center gap-3">
      <UiAvatar :path="user.avatar_path" :name="[user.first_name, user.last_name].filter(Boolean).join(' ')" size="sm" />

      <div class="min-w-0">
        <div class="flex min-w-0 flex-1 items-center gap-2">
          <span class="min-w-0 truncate font-medium">{{ user.first_name }} {{ user.last_name }}</span>
          <span v-if="user.role === 'manager'" class="rounded-full bg-black/10 px-1 text-[9px] text-black/60">Admin</span>
        </div>

        <div class="text-muted truncate text-xs">
          {{ user.description }}
        </div>
      </div>
    </div>

    <div class="flex min-w-0 flex-wrap justify-end gap-1.5">
      <span v-for="team in userTeams" :key="team.id" class="truncate rounded-full border border-black/6 bg-black/3 px-2 py-0.5 text-[11px] text-black/55">
        {{ team.name }}
      </span>
    </div>
  </button>
</template>
