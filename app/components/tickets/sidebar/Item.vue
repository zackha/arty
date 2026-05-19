<script setup lang="ts">
const props = defineProps<{ ticket: any; query?: string }>();

const titleParts = computed(() => highlight(props.ticket.title ?? "", props.query ?? ""));

const { userMap, me } = useWorkspace();
const route = useRoute();

const active = computed(() => route.params.number === String(props.ticket?.number ?? ""));

const shortDate = computed(() => {
  const d = new Date(props.ticket?.updated_at);
  if (isNaN(d.getTime())) return "";
  const ms = Date.now() - d.getTime();
  return ms < 86400000 ? d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : `${Math.floor(ms / 86400000)} gün`;
});

const eventBadge = computed(() => {
  const ev = props.ticket?.last_event;
  if (!ev) return null;
  if (ev.type === "comment" || ev.type === "comment_updated") return { icon: "bubble.circle.fill", cls: "text-black/40" };
  if (ev.type === "status_changed") {
    const m = STATUS_META[ev.payload?.to as TicketStatus];
    return m ? { icon: m.icon, cls: m.tone } : null;
  }
  if (ev.type === "priority_changed") {
    const m = PRIORITY_META[ev.payload?.to as TicketPriority];
    return m ? { icon: "flag.circle.fill", cls: m.menuIconClass } : null;
  }
  if (ev.type === "assignee_changed") return { icon: "person.2.circle.fill", cls: "text-black/40" };
  return null;
});

const isUnread = computed(() => {
  const myId = me.value?.auth_user_id;
  const viewedAt = props.ticket?.my_viewed_at;
  const ev = props.ticket?.last_event;

  if (!viewedAt && props.ticket?.created_by !== myId) return true;

  if (ev?.created_at && ev.actor_id !== myId) {
    return !viewedAt || new Date(ev.created_at) > new Date(viewedAt);
  }

  return false;
});

const preview = computed(() => {
  const ev = props.ticket?.last_event;
  if (!ev) return stripMarkdown(props.ticket?.description ?? "").slice(0, 100);

  const by = userMap.value.get(ev.actor_id)?.first_name ?? "";

  if (ev.type === "comment") return `${by}: ${stripMarkdown(ev.preview ?? "")}`;
  if (ev.type === "status_changed") {
    const label = STATUS_META[ev.payload?.to as TicketStatus]?.label ?? ev.payload?.to;
    return ev.payload?.ai ? `Arty durumu ${label} olarak güncelledi` : `${by} durumu ${label} olarak güncelledi`;
  }
  if (ev.type === "priority_changed") return `${by} önceliği ${PRIORITY_META[ev.payload?.to as TicketPriority]?.label ?? ev.payload?.to} olarak güncelledi`;
  if (ev.type === "assignee_changed") {
    const a = userMap.value.get(ev.payload?.to);
    const n = a ? `${a.first_name ?? ""} ${a.last_name ?? ""}`.trim() : "";
    return n ? `${by} sorumluyu ${n} olarak güncelledi` : `${by} sorumluyu güncelledi`;
  }
  if (ev.type === "comment_updated") return `${by} bir yorumu düzenledi`;
  return `${by} talebi güncelledi`;
});
</script>

<template>
  <div
    class="hover:bg-desert-storm-50 flex w-full cursor-pointer gap-2.5 rounded-xl p-3.5 transition"
    :class="active ? 'bg-desert-storm-50' : ''"
    @click="navigateTo(`/ticket/${ticket.number}`)">
    <div class="relative shrink-0">
      <UiAvatar
        :path="ticket.created_by_user?.avatar_path ?? null"
        :name="`${ticket.created_by_user?.first_name ?? ''} ${ticket.created_by_user?.last_name ?? ''}`.trim()"
        size="xl" />
      <div v-if="eventBadge" :class="eventBadge.cls" class="absolute -right-1 -bottom-1 flex size-4.5 items-center justify-center rounded-full bg-white p-0.5">
        <UiSystemIcon :name="eventBadge.icon" weight="medium" class="size-4.5" />
      </div>
    </div>

    <div class="flex min-w-0 flex-1 items-center gap-2 text-left">
      <div class="flex min-w-0 flex-1 flex-col gap-1 font-medium">
        <span class="flex min-w-0 items-center gap-1.5 truncate" :class="isUnread ? 'font-semibold' : 'text-black/50'">
          <span v-if="isUnread" class="size-2 shrink-0 rounded-full bg-blue-500" />
          <span class="space-x-1 truncate"
            ><span class="opacity-55">#{{ ticket.number }}</span>
            <template v-for="(seg, i) in titleParts" :key="i"
              ><mark v-if="seg.match" class="rounded-[2px] bg-yellow-200/80">{{ seg.text }}</mark
              ><span v-else>{{ seg.text }}</span></template
            ></span
          >
        </span>
        <span v-if="preview" class="min-w-0 truncate text-xs" :class="isUnread ? 'text-black/60' : 'text-black/40'">{{ preview }}</span>
      </div>
      <div class="flex shrink-0 flex-col items-end gap-2">
        <UiSystemIcon :name="STATUS_META[ticket.status as TicketStatus].icon" :class="STATUS_META[ticket.status as TicketStatus].tone" weight="medium" class="size-4" />
        <div class="flex items-center gap-1">
          <UiSystemIcon
            v-if="ticket.priority === 'urgent'"
            name="exclamationmark.square.fill"
            weight="bold"
            class="-mt-px size-3.5 text-red-500"
            :title="PRIORITY_META.urgent.label" />
          <span class="text-xs leading-none font-medium text-black/50">{{ shortDate }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
