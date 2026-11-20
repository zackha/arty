<script setup lang="ts">
defineProps<{ typingText: string }>();

const emit = defineEmits<{
  settings: [];
  remove: [];
}>();

const { activeThread, threadTitle, isGroup, threadAvatar, threadIconSrc, threadAvatarBucket, isPending, usersById, userName } = useMessages();
const { start } = useCall();

const ACTION =
  "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-black/80 hover:bg-desert-storm-50 aria-expanded:bg-desert-storm-50 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent";

const inGroup = computed(() => isGroup(activeThread.value));
// Who a direct chat is with ("" in a group)
const peerId = computed(() => (inGroup.value ? "" : (activeThread.value?.participant_user_ids?.[0] ?? "")));
const { user: peer, status } = useWorkspaceUser(peerId);
const members = computed(() => [...(activeThread.value?.participant_user_ids ?? []).map((id) => userName(usersById.value.get(id))), "Sen"].join(", "));
// A group has settings once it is saved, with its first message
const hasSettings = computed(() => inGroup.value && !isPending());

// The thread's name opens what there is to know about it: the person's card, or the group's settings.
const cardOpen = ref(false);
const openInfo = (open: boolean) => {
  if (peerId.value) cardOpen.value = open;
  else if (open && hasSettings.value) emit("settings");
};

// Calls are between two people, so only a direct chat offers them, and not with someone who has left.
const calls = computed(() => (peer.value && !peer.value.deactivated_at ? CALL_INTENTS.map((intent) => ({ ...intent, enabled: canCall(intent.id, status.value) })) : []));

const menu = computed(() => [
  ...(hasSettings.value ? [[{ label: "Grup ayarları", icon: "i-akar-icons-gear", onSelect: () => emit("settings") }]] : []),
  [{ label: "Sohbeti sil", color: "error" as const, icon: "i-akar-icons-trash-can", onSelect: () => emit("remove") }],
]);
</script>

<template>
  <!-- Measured on WhatsApp's: 64px, a 40px avatar, the name over a quieter line that says who is typing, else how the
       person is doing or who is in the group -->
  <header class="z-10 flex h-16 shrink-0 items-center gap-4 bg-white px-4 shadow-[0_1px_4px_rgb(10_10_10/0.12)]">
    <UPopover :open="cardOpen" :content="{ align: 'start' }" :ui="{ content: 'w-71 rounded-3xl' }" @update:open="openInfo">
      <button type="button" class="me-auto flex min-w-0 items-center gap-3.75 text-left" :class="peerId || hasSettings ? 'cursor-pointer' : 'cursor-default'">
        <UiAvatar
          :src="inGroup ? threadIconSrc(activeThread) : null"
          :path="threadAvatar(activeThread)"
          :bucket="threadAvatarBucket(activeThread)"
          :name="threadTitle(activeThread)"
          size="xl"
          class="shrink-0" />
        <span class="min-w-0">
          <span class="block truncate text-base/5.25 text-neutral-950">{{ threadTitle(activeThread) }}</span>
          <span class="block truncate text-[0.8125rem]/5 text-black/60">
            <template v-if="typingText">{{ typingText }}</template>
            <UiPresenceText v-else-if="peerId" :user-id="peerId" />
            <template v-else>{{ members }}</template>
          </span>
        </span>
      </button>

      <template #content>
        <UiPersonCard :user-id="peerId" @close="cardOpen = false" />
      </template>
    </UPopover>

    <UTooltip v-for="intent in calls" :key="intent.id" :text="intent.label">
      <button type="button" :class="ACTION" :aria-label="intent.label" :disabled="!intent.enabled" @click="start(peerId, intent.id)">
        <UIcon :name="intent.icon" class="size-5" />
      </button>
    </UTooltip>

    <UDropdownMenu :items="menu" :content="{ align: 'end' }">
      <button type="button" :class="ACTION" aria-label="Sohbet seçenekleri">
        <UiSystemIcon name="ellipsis" weight="medium" class="size-5 rotate-90" />
      </button>
    </UDropdownMenu>
  </header>
</template>
