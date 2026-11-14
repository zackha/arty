<script setup lang="ts">
const props = defineProps<{ ticket: any; query?: string }>();

const titleParts = computed(() => highlight(props.ticket.title ?? "", props.query ?? ""));

const { userMap } = useWorkspace();
const route = useRoute();

const active = computed(() => route.params.number === String(props.ticket?.number ?? ""));

const shortDate = computed(() => {
  const d = new Date(props.ticket?.updated_at);
  if (isNaN(d.getTime())) return "";
  const ms = Date.now() - d.getTime();
  return ms < 86400000 ? d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : `${Math.floor(ms / 86400000)} gün`;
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
    const n = personName(a);
    return n ? `${by} sorumluyu ${n} olarak güncelledi` : `${by} sorumluyu güncelledi`;
  }
  if (ev.type === "comment_updated") return `${by} bir yorumu düzenledi`;
  return `${by} talebi güncelledi`;
});
</script>

<template>
  <div
    class="flex w-full cursor-pointer gap-2.5 rounded-xl p-3.5 hover:bg-desert-storm-50"
    :class="active ? 'bg-desert-storm-50' : ''"
    @click="navigateTo(`/ticket/${ticket.number}`)">
    <UiAvatar :user="userMap.get(ticket.created_by) ?? ticket.created_by_user" size="xl" class="shrink-0" />

    <!-- The time sits on the title's line, on its baseline, as a chat list shows a message's; the preview runs the full
         width under both. The unread dot is inline so the line keeps the title's baseline, its centre on the capitals'
         middle (Inter's capitals are 0.727em tall). -->
    <div class="flex min-w-0 flex-1 flex-col justify-center gap-1 text-left">
      <div class="flex min-w-0 items-baseline gap-2">
        <span class="min-w-0 flex-1 truncate" :class="ticket.is_unread ? 'font-semibold' : 'font-medium text-black/55'"
          ><span v-if="ticket.is_unread" class="me-1.5 inline-block size-2 rounded-full bg-blue-500 align-[calc(0.3635em-0.25rem)]" /><template
            v-for="(seg, i) in titleParts"
            :key="i"
            ><mark v-if="seg.match" class="rounded-[2px] bg-yellow-200/80">{{ seg.text }}</mark
            ><span v-else>{{ seg.text }}</span></template
          ></span
        >
        <span class="shrink-0 text-xs text-black/55">{{ shortDate }}</span>
      </div>
      <span v-if="preview" class="min-w-0 truncate text-xs" :class="ticket.is_unread ? 'text-black/75' : 'text-black/50'">{{ preview }}</span>
    </div>
  </div>
</template>
