<script setup lang="ts">
const props = defineProps<{ userId: string }>();
const emit = defineEmits<{ close: [] }>();

const { user, name, status, online, userTeams } = useWorkspaceUser(() => props.userId);
const { me } = useWorkspace();
const isMe = computed(() => me.value?.auth_user_id === props.userId);
const watchingScreen = useState<string>("screen:watch", () => "");
const { threads, pending, activeId, clearPending } = useMessages();
const pane = useState("pane");
const openDmRequest = useState<string>("chat:open-dm", () => "");
const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);
const ticketCreateAssignee = useState<string>("ticket-create-assignee", () => "");

const openDm = () => {
  const existing = threads.value.find((t) => !t.title?.trim() && t.participant_user_ids?.length === 1 && t.participant_user_ids[0] === props.userId)?.id;

  emit("close");
  clearPending();
  pane.value = "messages";
  navigateTo("/messages");

  if (existing) {
    activeId.value = existing;
    openDmRequest.value = existing;
  } else {
    pending.value = {
      title: null,
      display_title: name.value,
      participant_user_ids: [props.userId],
      iconFile: null,
      icon_src: null,
      messages: [],
      created_at: new Date().toISOString(),
    };
    activeId.value = PENDING_ID;
    openDmRequest.value = PENDING_ID;
  }
};

const requestScreen = () => {
  emit("close");
  watchingScreen.value = props.userId;
};

const openTicket = () => {
  emit("close");
  ticketCreateAssignee.value = props.userId;
  ticketCreateOpen.value = true;
};
</script>

<template>
  <div class="flex flex-col bg-white text-black">
    <div class="flex flex-col items-center p-4 text-center">
      <div class="relative mb-3">
        <UiAvatar :name="name" :path="user?.avatar_path" :status="status" loading="lazy" size="3xl" class="size-18 ring-1 ring-black/8" />
        <!-- The card focuses this button when it opens; only keyboard focus should bring up the tooltip. -->
        <UTooltip v-if="!isMe && online" :delay-duration="0" ignore-non-keyboard-focus text="Ekranı izle" :ui="{ content: 'font-medium bg-black text-white ring-black' }">
          <button
            type="button"
            aria-label="Ekranı izle"
            class="absolute -top-1 -right-1.5 z-20 flex size-6.5 cursor-pointer items-center justify-center rounded-full bg-black text-white ring-3 ring-white transition hover:scale-110 active:scale-95"
            @click="requestScreen">
            <UIcon name="i-akar-icons-desktop-device" class="size-3.5" />
          </button>
        </UTooltip>
      </div>
      <p class="text-sm leading-tight font-semibold">{{ name }}</p>
      <p v-if="user?.description" class="mt-0.5 text-[11px] text-black/40">{{ user.description }}</p>
      <p v-if="!online && user?.last_seen_at" class="mt-0.5 text-[11px] text-black/30">
        <NuxtTime locale="tr-TR" :datetime="user.last_seen_at" relative />
      </p>
      <div v-if="userTeams.length" class="mt-2.5 flex flex-wrap justify-center gap-1">
        <span v-for="team in userTeams" :key="team" class="rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-semibold text-black/50">
          {{ team }}
        </span>
      </div>
    </div>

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
        @click="openTicket">
        Yeni Talep
      </button>
    </div>
  </div>
</template>
