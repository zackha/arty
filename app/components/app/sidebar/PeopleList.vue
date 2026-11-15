<script setup lang="ts">
const { activeUsers, presence } = useWorkspace();

const statusRank = { active: 0, call: 1, idle: 2, offline: 3 };
const rank = (user: WorkspaceUser) => statusRank[presence.value[user.auth_user_id]?.status ?? "offline"];
const lastSeen = (user: WorkspaceUser) => (user.last_seen_at ? Date.parse(user.last_seen_at) : 0);

// Active, then on a call, then idle, then offline by most recently seen.
const people = computed(() => [...activeUsers.value].sort((a, b) => rank(a) - rank(b) || lastSeen(b) - lastSeen(a)));
</script>

<template>
  <!-- The rail's full width, so the blurred edge has no sides of its own around the avatars -->
  <UiScrollFade color="desert-storm-50" class="-mx-3">
    <div class="grid gap-1 px-3">
      <AppSidebarPersonCard v-for="user in people" :key="user.auth_user_id" :user-id="user.auth_user_id" />
    </div>
  </UiScrollFade>
</template>
