<script setup lang="ts">
const { activeUsers, presence } = useWorkspace();

const statusRank = { active: 0, call: 1, idle: 2, offline: 3 };
const rank = (user: WorkspaceUser) => statusRank[presence.value[user.auth_user_id]?.status ?? "offline"];
const lastSeen = (user: WorkspaceUser) => (user.last_seen_at ? Date.parse(user.last_seen_at) : 0);

// Active, then on a call, then idle, then offline by most recently seen.
const people = computed(() => [...activeUsers.value].sort((a, b) => rank(a) - rank(b) || lastSeen(b) - lastSeen(a)));

const list = ref<HTMLElement>();
const atBottom = ref(true);

const updateAtBottom = () => {
  const el = list.value;
  if (el) atBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < 8;
};

onMounted(updateAtBottom);
watch(people, () => nextTick(updateAtBottom));
</script>

<template>
  <div ref="list" class="min-h-0 space-y-1" @scroll="updateAtBottom">
    <AppSidebarPersonCard v-for="user in people" :key="user.auth_user_id" :user-id="user.auth_user_id" />

    <Transition name="fade">
      <button
        v-if="!atBottom"
        type="button"
        aria-label="Aşağı kaydır"
        class="to-desert-storm-50 sticky bottom-0 -mt-14 flex h-14 w-full cursor-pointer items-end justify-center bg-linear-to-b from-transparent pb-1"
        @click="list?.scrollTo({ top: list.scrollHeight, behavior: 'smooth' })">
        <UIcon name="i-akar-icons-chevron-down" class="size-3.5 text-black/30" />
      </button>
    </Transition>
  </div>
</template>
