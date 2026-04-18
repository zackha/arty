<script setup lang="ts">
defineProps<{ user: SidebarUser; isMe?: boolean }>();
const emit = defineEmits<{ (e: "open-ticket", userId: string): void }>();

const { threads, pending, activeId, pendingId, clearPending } = useMessages();
const rightPane = useState("right-pane");
const openDmRequest = useState("chat:open-dm", () => "");

const openDm = (userId: string, userName: string) => {
  const existing = threads.value.find((t) => !t.title?.trim() && t.participant_user_ids?.length === 1 && t.participant_user_ids?.[0] === userId)?.id;
  clearPending();
  if (existing) {
    activeId.value = existing;
    openDmRequest.value = existing;
  } else {
    pending.value = { title: null, display_title: userName, participant_user_ids: [userId], iconFile: null, icon_src: null, messages: [], created_at: new Date().toISOString() };
    activeId.value = pendingId;
    openDmRequest.value = pendingId;
  }
  rightPane.value = "messages";
};
</script>

<template>
  <UPopover :content="{ side: 'right', align: 'start' }" :ui="{ content: 'shadow-card w-46 ring-0 rounded-3xl overflow-hidden' }">
    <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" :text="user.name">
      <button type="button" class="flex w-full cursor-pointer items-center gap-2 rounded-xl p-2 transition hover:bg-zinc-800/10">
        <UiAvatar :name="user.name" :path="user.avatar_path" loading="lazy" :class="user.online ? '' : 'opacity-20'" size="xs" />
      </button>
    </UTooltip>

    <template #content>
      <div class="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl bg-white p-3 text-center">
        <div class="absolute inset-0 mask-[linear-gradient(to_bottom,black,transparent)] bg-cover bg-center opacity-70" style="background-image: url(/usercard-bg.svg)" />
        <div class="absolute inset-0 bg-white/40" />
        <div class="relative mb-2 shrink-0">
          <UiAvatar :name="user.name" :path="user.avatar_path" loading="lazy" size="3xl" class="size-18 shadow-xl ring-3 ring-white/70" />
          <span v-if="user.online" class="absolute right-0 bottom-0 size-4 rounded-full bg-green-500 ring-2 ring-white" />
        </div>
        <p class="relative text-lg font-medium">{{ user.name }}</p>
        <p class="relative text-xs text-black/40" :class="!isMe && !user.online && user.last_seen_at ? 'mb-1' : 'mb-2'">{{ user.description }}</p>
        <div v-if="!isMe" class="relative mt-1 flex w-full gap-1.5">
          <button type="button" class="button flex-1 bg-blue-500 px-3 text-xs" @click="emit('open-ticket', user.id)">Talep Oluştur</button>
          <button type="button" class="button bg-blue-500 px-2" @click="openDm(user.id, user.name)">
            <UiSystemIcon name="ellipsis.bubble.fill" weight="medium" class="size-3" />
          </button>
        </div>
        <p v-if="!user.online && user.last_seen_at" class="relative mt-2 text-[9px] text-black/40">
          Son görülme: <NuxtTime locale="tr-TR" :datetime="user.last_seen_at" relative />
        </p>
      </div>
    </template>
  </UPopover>
</template>
