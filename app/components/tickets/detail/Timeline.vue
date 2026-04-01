<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const items = computed(() => (props.ticket?.timeline || []).filter((item: any) => !["comment_updated", "updated"].includes(item.type)));

const commentUpdatedMap = computed(() => {
  const map: Record<string, { from?: string; updatedAt?: string }> = {};

  for (const item of props.ticket?.timeline || []) {
    if (item.type !== "comment_updated" || !item.data?.commentId) continue;

    const next = {
      from: item.data.from ?? "",
      updatedAt: item.data.updatedAt ?? item.created_at ?? "",
    };

    const current = map[item.data.commentId];
    if (!current) {
      map[item.data.commentId] = next;
      continue;
    }

    if (new Date(next.updatedAt || 0).getTime() >= new Date(current.updatedAt || 0).getTime()) {
      map[item.data.commentId] = next;
    }
  }

  return map;
});

const timelineKey = (item: any) =>
  item?.__key ?? item?.id ?? (item?.type === "comment" ? `comment-${item?.data?.commentId ?? item?.created_at ?? ""}` : `${item?.type}-${item?.created_at ?? ""}`);
</script>

<template>
  <TransitionGroup name="timeline" tag="div">
    <div v-for="item in items" :key="timelineKey(item)">
      <div class="h-5.5 w-px border-r border-[#d0d7de] pl-21"></div>

      <TicketsDetailTimelineComment v-if="item.type === 'comment'" :ticket="ticket" :item="item" :updated="commentUpdatedMap[item.data?.commentId]" />

      <TicketsDetailTimelineEvent v-else :ticket="ticket" :item="item" />
    </div>
  </TransitionGroup>
</template>

<style scoped>
.timeline-enter-active,
.timeline-leave-active,
.timeline-move {
  transition: all 0.2s ease;
}

.timeline-enter-from,
.timeline-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
</style>
