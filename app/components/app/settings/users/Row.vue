<script setup lang="ts">
const props = defineProps<{
  user: WorkspaceUser;
  inactive?: boolean;
  reactivating?: boolean;
}>();

defineEmits<{
  (e: "edit", userId: string): void;
  (e: "reactivate", userId: string): void;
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
  <div class="grid w-full grid-cols-[2.2fr_1.4fr] items-center justify-between px-4 py-3.5 text-left transition hover:bg-black/3">
    <button v-if="!inactive" type="button" class="flex min-w-0 cursor-pointer items-center gap-3 text-left" @click="$emit('edit', user.auth_user_id)">
      <UiAvatar :path="user.avatar_path" :name="[user.first_name, user.last_name].filter(Boolean).join(' ')" size="sm" />
      <div class="min-w-0">
        <div class="flex min-w-0 items-center gap-2">
          <span class="min-w-0 truncate font-medium">{{ user.first_name }} {{ user.last_name }}</span>
          <span v-if="user.role === 'manager'" class="rounded-full bg-black/10 px-1 text-[9px] text-black/60">Admin</span>
        </div>
        <div class="text-muted truncate text-xs">{{ user.description }}</div>
      </div>
    </button>

    <div v-else class="flex min-w-0 items-center gap-3">
      <UiAvatar :path="user.avatar_path" :name="[user.first_name, user.last_name].filter(Boolean).join(' ')" size="sm" />
      <div class="min-w-0">
        <div class="flex min-w-0 items-center gap-2">
          <span class="min-w-0 truncate font-medium">{{ user.first_name }} {{ user.last_name }}</span>
          <span v-if="user.role === 'manager'" class="rounded-full bg-black/10 px-1 text-[9px] text-black/60">Admin</span>
        </div>
        <div class="text-muted truncate text-xs">{{ user.email }}</div>
      </div>
    </div>

    <div class="flex min-w-0 items-center justify-end gap-2">
      <div class="flex min-w-0 flex-wrap justify-end gap-1.5">
        <span v-for="team in userTeams" :key="team.id" class="truncate rounded-full border border-black/6 bg-black/3 px-2 py-0.5 text-[11px] text-black/55">
          {{ team.name }}
        </span>
      </div>
      <button v-if="inactive" type="button" class="button shrink-0 bg-blue-500 px-3 py-1.5 text-xs" :disabled="reactivating" @click="$emit('reactivate', user.auth_user_id)">
        <span class="btn-label" :class="{ loading: reactivating }">Aktifleştir</span>
        <UiSpinner class="btn-loader size-3.5" :class="{ loading: reactivating }" />
      </button>
    </div>
  </div>
</template>
