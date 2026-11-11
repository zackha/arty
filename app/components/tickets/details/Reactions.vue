<script setup lang="ts">
// A description's or comment's reactions (commentId null: the description), one pill per reaction in the order each was
// first given, with its count and, on hover, who gave it. A pill gives the reaction or takes it back. Nothing shows
// while there is none.
const props = defineProps<{
  ticket?: any;
  commentId: string | null;
}>();

const { me } = useWorkspace();
const { react } = useTickets();

const names = new Intl.ListFormat("tr", { type: "conjunction" });

const pills = computed(() => {
  const myId = me.value?.auth_user_id;
  const givers = new Map<TicketReactionKey, string[]>();
  for (const r of (props.ticket?.reactions ?? []) as TicketReaction[]) {
    if (r.comment_id === props.commentId) givers.set(r.reaction, [...(givers.get(r.reaction) ?? []), r.user_id]);
  }

  return [...givers].map(([reaction, userIds]) => {
    const mine = userIds.includes(myId ?? "");
    const others = userIds.filter((id) => id !== myId).map((id) => personName(props.ticket?.user_map?.[id]));
    return { reaction, count: userIds.length, mine, who: names.format(mine ? ["Sen", ...others] : others) };
  });
});
</script>

<template>
  <div v-if="pills.length" class="flex flex-wrap gap-1.5 px-3 pb-3">
    <UTooltip v-for="pill in pills" :key="pill.reaction" :text="pill.who" :content="{ side: 'top' }">
      <button
        type="button"
        class="flex h-6 cursor-pointer items-center gap-1 rounded-full ps-1.5 pe-2 ring ring-inset"
        :class="pill.mine ? 'bg-blue-50 ring-blue-500/30 hover:bg-blue-100 hover:ring-blue-500/40' : 'bg-white ring-black/10 hover:bg-zinc-100'"
        :aria-pressed="pill.mine"
        @click="react(commentId, pill.reaction, !pill.mine)">
        <span class="text-sm leading-none">{{ TICKET_REACTIONS[pill.reaction] }}</span>
        <span class="text-xs font-medium tabular-nums" :class="pill.mine ? 'text-blue-600' : 'text-black/60'">{{ pill.count }}</span>
      </button>
    </UTooltip>
  </div>
</template>
