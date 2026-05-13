<script setup lang="ts">
const { users: workspaceUsers, me } = useWorkspace();
const onlineUserIds = useState<string[]>("workspace:online-user-ids", () => []);

defineEmits<{ "open-ticket": [userId: string] }>();

const sortedUserIds = computed(() =>
  [...workspaceUsers.value]
    .sort((a, b) => {
      const aOnline = onlineUserIds.value.includes(a.auth_user_id);
      const bOnline = onlineUserIds.value.includes(b.auth_user_id);
      if (aOnline !== bOnline) return Number(bOnline) - Number(aOnline);
      const aTime = a.last_seen_at ? new Date(a.last_seen_at).getTime() : 0;
      const bTime = b.last_seen_at ? new Date(b.last_seen_at).getTime() : 0;
      return bTime - aTime;
    })
    .map((u) => u.auth_user_id),
);

const rootEl = ref<HTMLElement | null>(null);
const isScrolledToBottom = ref(true);

const checkScroll = () => {
  if (!rootEl.value) return;
  const { scrollTop, scrollHeight, clientHeight } = rootEl.value;
  isScrolledToBottom.value = scrollHeight - scrollTop - clientHeight < 8;
};

onMounted(() => nextTick(checkScroll));
watch(sortedUserIds, () => nextTick(checkScroll));
</script>

<template>
  <div ref="rootEl" class="min-h-0 space-y-1" @scroll="checkScroll">
    <AppSidebarPersonCard
      v-for="userId in sortedUserIds"
      :key="userId"
      :user-id="userId"
      :is-me="userId === me?.auth_user_id"
      @open-ticket="$emit('open-ticket', $event)" />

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
