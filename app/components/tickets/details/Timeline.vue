<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
  pending?: boolean;
}>();

const { readCursor } = useTickets();
const { me } = useWorkspace();

const scrollTargetEl = shallowRef<HTMLElement | null>(null);
function setScrollTargetRef(el: Element | ComponentPublicInstance | null) {
  scrollTargetEl.value = el as HTMLElement | null;
}

watch(
  scrollTargetEl,
  (el) => {
    if (el) el.scrollIntoView({ behavior: "instant", block: "start" });
  },
  { flush: "post" },
);

const items = computed(() => {
  const comments = props.ticket?.comments || [];
  const events = (props.ticket?.events || []).filter((item: any) => !["comment_updated", "updated"].includes(item.type));
  return [...comments, ...events].sort((a: any, b: any) => new Date(a?.created_at || 0).getTime() - new Date(b?.created_at || 0).getTime());
});

const commentUpdatedMap = computed(() => {
  const map: Record<string, Array<{ from: string; updatedAt: string; actorId: string }>> = {};

  for (const item of props.ticket?.events || []) {
    if (item.type !== "comment_updated" || !item.data?.commentId) continue;
    const key = String(item.data.commentId);
    if (!map[key]) map[key] = [];
    map[key]!.push({
      from: item.data.from ?? "",
      updatedAt: item.data.updatedAt ?? item.created_at ?? "",
      actorId: item.actor_id ?? "",
    });
  }

  for (const key of Object.keys(map)) {
    map[key]!.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  return map;
});

const timelineKey = (item: any) =>
  item?.__key ?? item?.id ?? (item?.type === "comment" ? `comment-${item?.data?.commentId ?? item?.created_at ?? ""}` : `${item?.type}-${item?.created_at ?? ""}`);

const firstUnreadIdx = computed(() => {
  const cursor = readCursor.value;
  if (!cursor) return -1;
  const myId = me.value?.auth_user_id;
  const idx = items.value.findIndex((item) => item.actor_id !== myId && new Date(item.created_at) > new Date(cursor));
  return idx;
});

const scrollTargetIdx = computed(() => (firstUnreadIdx.value !== -1 ? firstUnreadIdx.value : items.value.length - 1));

const isNew = (idx: number) => firstUnreadIdx.value !== -1 && idx >= firstUnreadIdx.value;
</script>

<template>
  <div>
    <div v-if="pending && !items.length" class="flex items-center py-4 pl-21 text-black/35">
      <UiSpinner class="size-3.5" />
    </div>

    <template v-for="(item, idx) in items" :key="timelineKey(item)">
      <div
        :ref="firstUnreadIdx === -1 && idx === scrollTargetIdx ? setScrollTargetRef : undefined"
        class="h-5.5 w-px scroll-mt-7 pl-21"
        :class="firstUnreadIdx !== -1 && idx > firstUnreadIdx ? 'border-r border-blue-400' : 'border-r border-[#d0d7de]'" />

      <template v-if="idx === firstUnreadIdx">
        <div :ref="setScrollTargetRef" class="flex scroll-mt-7 items-center pl-20">
          <div class="size-2 rounded-full bg-blue-400" />
        </div>
        <div class="h-5.5 w-px border-r border-blue-400 pl-21" />
      </template>

      <TicketsDetailsTimelineComment v-if="item.type === 'comment'" :ticket="ticket" :item="item" :updated="commentUpdatedMap[item.data?.commentId]" :is-new="isNew(idx)" />

      <TicketsDetailsTimelineEvent v-else :ticket="ticket" :item="item" :is-new="isNew(idx)" />
    </template>
  </div>
</template>
