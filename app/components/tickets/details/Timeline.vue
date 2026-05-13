<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
  pending?: boolean;
}>();

const { readCursor } = useTickets();
const { me } = useWorkspace();

const separatorEl = shallowRef<HTMLElement | null>(null);
const lastItemEl = shallowRef<HTMLElement | null>(null);

function setSeparatorRef(el: Element | ComponentPublicInstance | null) {
  separatorEl.value = el as HTMLElement | null;
}
function setLastItemRef(el: Element | ComponentPublicInstance | null) {
  lastItemEl.value = el as HTMLElement | null;
}

watch([separatorEl, lastItemEl], ([sep, last]) => {
  const target = sep ?? last;
  if (target) target.scrollIntoView({ behavior: "instant", block: "start" });
}, { flush: "post" });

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
  const idx = items.value.findIndex(
    (item) => item.actor_id !== myId && new Date(item.created_at) > new Date(cursor),
  );
  return idx;
});
</script>

<template>
  <div>
    <div v-if="pending && !items.length" class="flex items-center py-4 pl-21 text-black/35">
      <UiSpinner class="size-3.5" />
    </div>

    <template v-for="(item, idx) in items" :key="timelineKey(item)">
      <div v-if="idx === firstUnreadIdx" :ref="setSeparatorRef" class="flex items-center gap-2 py-2 scroll-mt-7">
        <div class="h-px flex-1 bg-blue-200" />
        <span class="text-[11px] font-medium text-blue-400">yeni</span>
        <div class="h-px flex-1 bg-blue-200" />
      </div>

      <div :ref="idx === items.length - 1 ? setLastItemRef : undefined" class="h-5.5 w-px border-r border-[#d0d7de] pl-21 scroll-mt-7"></div>

      <TicketsDetailsTimelineComment v-if="item.type === 'comment'" :ticket="ticket" :item="item" :updated="commentUpdatedMap[item.data?.commentId]" />

      <TicketsDetailsTimelineEvent v-else :ticket="ticket" :item="item" />
    </template>
  </div>
</template>
