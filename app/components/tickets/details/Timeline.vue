<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
  pending?: boolean;
}>();

const items = computed(() => {
  const comments = props.ticket?.comments || [];
  const events = (props.ticket?.events || []).filter((item: any) => !["comment", "comment_updated", "updated"].includes(item.type));
  return [...comments, ...events].sort((a: any, b: any) => new Date(a?.created_at || 0).getTime() - new Date(b?.created_at || 0).getTime());
});

const commentUpdatedMap = computed(() => {
  const map: Record<string, { from?: string; updatedAt?: string }> = {};

  for (const item of props.ticket?.events || []) {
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
  <div>
    <div v-if="pending && !items.length" class="flex items-center gap-2 py-4 pl-21 text-sm text-black/35">
      <UiSpinner class="size-3.5" />
      <span>Yükleniyor...</span>
    </div>

    <div v-for="item in items" :key="timelineKey(item)">
      <div class="h-5.5 w-px border-r border-[#d0d7de] pl-21"></div>

      <TicketsDetailsTimelineComment v-if="item.type === 'comment'" :ticket="ticket" :item="item" :updated="commentUpdatedMap[item.data?.commentId]" />

      <TicketsDetailsTimelineEvent v-else :ticket="ticket" :item="item" />
    </div>
  </div>
</template>
