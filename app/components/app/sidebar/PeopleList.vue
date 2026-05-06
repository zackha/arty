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
    .sort((a, b) => {
      if (a.online !== b.online) return Number(b.online) - Number(a.online);
      const aTime = a.last_seen_at ? new Date(a.last_seen_at).getTime() : 0;
      const bTime = b.last_seen_at ? new Date(b.last_seen_at).getTime() : 0;
      return a.online ? aTime - bTime : bTime - aTime;
    }),
);

const rootEl = ref<HTMLElement | null>(null);
const isScrolledToBottom = ref(true);

const checkScroll = () => {
  if (!rootEl.value) return;
  const { scrollTop, scrollHeight, clientHeight } = rootEl.value;
  isScrolledToBottom.value = scrollHeight - scrollTop - clientHeight < 8;
};

onMounted(() => nextTick(checkScroll));
watch(users, () => nextTick(checkScroll));
</script>

<template>
  <div ref="rootEl" class="min-h-0 space-y-1" @scroll="checkScroll">
    <AppSidebarPersonCard v-for="user in users" :key="user.id" :user="user" :is-me="user.id === me?.auth_user_id" @open-ticket="$emit('open-ticket', $event)" />

    <Transition name="fade">
      <div
        v-if="!isScrolledToBottom"
        class="sticky bottom-0 flex cursor-pointer flex-col items-center justify-end pb-1"
        style="height: 56px; margin-top: -56px; background: linear-gradient(to bottom, transparent, #f7f5f3)"
        @click="rootEl?.scrollTo({ top: rootEl.scrollHeight, behavior: 'smooth' })">
        <UIcon name="i-akar-icons-chevron-down" class="size-3.5 text-black/30" />
      </div>
    </Transition>
  </div>
</template>
