<script setup lang="ts">
// The add-reaction button of a description's or comment's header (commentId null: the description). It opens the
// reactions; the ones the person gave are marked, and picking one gives it or takes it back.
const props = defineProps<{
  ticket?: any;
  commentId: string | null;
}>();

const { me } = useWorkspace();
const { react } = useTickets();

const open = ref(false);
const given = computed(() =>
  ((props.ticket?.reactions ?? []) as TicketReaction[]).filter((r) => r.comment_id === props.commentId && r.user_id === me.value?.auth_user_id).map((r) => r.reaction),
);

const pick = (reaction: TicketReactionKey) => {
  open.value = false;
  void react(props.commentId, reaction, !given.value.includes(reaction));
};
</script>

<template>
  <UPopover v-model:open="open" :content="{ align: 'end', sideOffset: 6 }">
    <UButton square size="xs" variant="ghost" color="neutral" class="aria-expanded:bg-elevated cursor-pointer" aria-label="Tepki ekle">
      <UiSystemIcon name="face.smiling" weight="medium" class="size-4" />
    </UButton>

    <template #content>
      <div class="flex gap-0.5 p-1">
        <button
          v-for="(emoji, reaction) in TICKET_REACTIONS"
          :key="reaction"
          type="button"
          class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-lg leading-none"
          :class="given.includes(reaction) ? 'bg-blue-50 ring ring-blue-500/30 ring-inset hover:bg-blue-100' : 'hover:bg-black/5'"
          :aria-pressed="given.includes(reaction)"
          @click="pick(reaction)">
          {{ emoji }}
        </button>
      </div>
    </template>
  </UPopover>
</template>
