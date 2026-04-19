<script setup lang="ts">
const props = defineProps<{ user: SidebarUser; isMe?: boolean }>();
const emit = defineEmits<{ "open-ticket": [userId: string] }>();

const { threads, pending, activeId, PENDING_ID, clearPending } = useMessages();
const pane = useState("pane");
const openDmRequest = useState<string>("chat:open-dm", () => "");
const popoverOpen = ref(false);

const openDm = () => {
  const existing = threads.value.find((t) => !t.title?.trim() && t.participant_user_ids?.length === 1 && t.participant_user_ids[0] === props.user.id)?.id;

  popoverOpen.value = false;
  clearPending();
  pane.value = "messages";
  navigateTo("/messages");

  if (existing) {
    activeId.value = existing;
    openDmRequest.value = existing;
  } else {
    pending.value = {
      title: null,
      display_title: props.user.name,
      participant_user_ids: [props.user.id],
      iconFile: null,
      icon_src: null,
      messages: [],
      created_at: new Date().toISOString(),
    };
    activeId.value = PENDING_ID;
    openDmRequest.value = PENDING_ID;
  }
};
</script>

<template>
  <UPopover v-model:open="popoverOpen" :content="{ side: 'right', align: 'start' }" :ui="{ content: 'shadow-card w-46 ring-0 rounded-3xl overflow-hidden' }">
    <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" :text="user.name">
      <button type="button" class="flex w-full cursor-pointer items-center gap-2 rounded-xl p-2 transition hover:bg-zinc-800/10">
        <UiAvatar :name="user.name" :path="user.avatar_path" loading="lazy" :class="{ 'opacity-20': !user.online }" size="xs" />
      </button>
    </UTooltip>

    <template #content>
      <div class="flex flex-col bg-white text-black">
        <!-- Profile -->
        <div class="flex flex-col items-center p-4 text-center">
          <div class="relative mb-3">
            <UiAvatar :name="user.name" :path="user.avatar_path" loading="lazy" size="xl" class="size-14 ring-1 ring-black/8" />
            <span v-if="user.online" class="absolute right-0.5 bottom-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
          </div>
          <p class="text-sm leading-tight font-semibold">{{ user.name }}</p>
          <p v-if="user.description" class="mt-0.5 text-[11px] text-black/40">{{ user.description }}</p>
          <p v-else-if="!user.online && user.last_seen_at" class="mt-0.5 text-[11px] text-black/30">
            <NuxtTime locale="tr-TR" :datetime="user.last_seen_at" relative />
          </p>
          <div v-if="user.teams?.length" class="mt-2.5 flex flex-wrap justify-center gap-1">
            <span v-for="team in user.teams" :key="team" class="rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-semibold text-black/50">
              {{ team }}
            </span>
          </div>
        </div>

        <!-- Actions -->
        <div v-if="!isMe" class="grid grid-cols-2 border-t border-black/6 bg-black/5">
          <button
            type="button"
            class="flex cursor-pointer items-center justify-center border-r border-black/6 py-3 text-[11px] font-semibold text-black/50 transition hover:bg-black/4 hover:text-black/90"
            @click="openDm">
            Mesaj
          </button>
          <button
            type="button"
            class="flex cursor-pointer items-center justify-center py-3 text-[11px] font-semibold text-black/50 transition hover:bg-black/4 hover:text-black/90"
            @click="emit('open-ticket', user.id)">
            Yeni Talep
          </button>
        </div>
      </div>
    </template>
  </UPopover>
</template>
