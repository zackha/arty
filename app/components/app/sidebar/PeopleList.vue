<script setup lang="ts">
const { users: workspaceUsers, teams, me } = useWorkspace();
const { onlineUserIds } = useWorkspacePresence();

defineEmits<{
  (e: "open-ticket", userId: string): void;
}>();

const teamNamesByUserId = computed(() => {
  const map = new Map<string, Set<string>>();
  for (const team of teams.value.filter((t) => !t.is_default)) {
    for (const member of [...team.members, ...team.supervisors]) {
      if (!map.has(member.auth_user_id)) map.set(member.auth_user_id, new Set());
      map.get(member.auth_user_id)?.add(team.name);
    }
  }
  return map;
});

const users = computed<SidebarUser[]>(() =>
  workspaceUsers.value
    .map((user) => {
      const name = [user.first_name, user.last_name].filter(Boolean).join(" ").trim() || user.email || "İsimsiz kullanıcı";
      const teamNames = [...(teamNamesByUserId.value.get(user.auth_user_id) ?? new Set())];

      return {
        id: user.auth_user_id,
        name,
        teams: teamNames,
        description: user.description?.trim(),
        online: onlineUserIds.value.includes(user.auth_user_id),
        avatar_path: user.avatar_path,
        last_seen_at: user.last_seen_at,
      };
    })
    .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name, "tr")),
);
</script>

<template>
  <div class="min-h-0 space-y-1">
    <AppSidebarPersonCard v-for="user in users" :key="user.id" :user="user" :is-me="user.id === me?.auth_user_id" @open-ticket="$emit('open-ticket', $event)" />
  </div>
</template>
