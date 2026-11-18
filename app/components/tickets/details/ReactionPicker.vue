<script setup lang="ts">
// The add-reaction button of a description's or comment's header (commentId null: the description). It opens the
// reactions; the ones the person gave are marked, and picking one gives it or takes it back.
const props = defineProps<{
  ticket?: any;
  commentId: string | null;
}>();

const { me } = useWorkspace();
const { react } = useTickets();

const given = computed(() =>
  ((props.ticket?.reactions ?? []) as TicketReaction[]).filter((r) => r.comment_id === props.commentId && r.user_id === me.value?.auth_user_id).map((r) => r.reaction),
);
</script>

<template>
  <UiReactionPicker :given="given" :content="{ align: 'end', sideOffset: 6 }" @pick="react(commentId, $event, !given.includes($event))">
    <UButton square size="xs" variant="ghost" color="neutral" class="cursor-pointer aria-expanded:bg-elevated" aria-label="Tepki ekle">
      <UiSystemIcon name="face.smiling" weight="medium" class="size-4" />
    </UButton>
  </UiReactionPicker>
</template>
