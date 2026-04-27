<script setup lang="ts">
const props = defineProps<{
  ticket: any;
}>();

const { selectedId, select } = useTickets();
const { me, teams } = useWorkspace();

const active = computed(() => String(selectedId.value ?? "") === String(props.ticket?.id ?? ""));

const myId = computed(() => me.value?.auth_user_id ?? me.value?.id ?? null);

const supervisedMemberIds = computed(() => {
  if (!myId.value) return new Set<string>();
  const ids = new Set<string>();
  for (const team of teams.value) {
    if (team.supervisors.some((s) => s.auth_user_id === myId.value)) {
      for (const m of team.members) {
        if (m.auth_user_id) ids.add(m.auth_user_id);
      }
    }
  }
  return ids;
});

const actionBadge = computed(() => {
  const t = props.ticket;
  if (!t || t.__creating || !myId.value) return null;

  const assignedTo = t.assigned_to ? String(t.assigned_to) : null;
  const createdBy = t.created_by ? String(t.created_by) : null;
  const status: string = t.status;

  const iAmAssignee = assignedTo === myId.value;
  const iAmCreator = createdBy === myId.value;
  const isMyTeam = assignedTo != null && supervisedMemberIds.value.has(assignedTo);

  if (status === "resolved" && !iAmAssignee && (iAmCreator || isMyTeam)) {
    return { label: "Onay bekliyor", cls: "text-blue-600 bg-blue-50 ring-blue-300" };
  }

  if (status === "open" && assignedTo && (iAmAssignee || isMyTeam)) {
    return { label: "Aksiyon bekliyor", cls: "text-orange-600 bg-orange-50 ring-orange-300" };
  }

  return null;
});
</script>

<template>
  <div
    class="hover:bg-desert-storm-50 border-desert-storm-100 flex w-full cursor-pointer gap-2.5 border-t px-4 py-5 pe-4.5 transition last:border-b"
    :class="active ? 'bg-desert-storm-50' : ''"
    @click="!ticket.__creating && (select(String(ticket.id)), navigateTo(`/ticket/${ticket.number}`))">
    <UiSystemIcon
      v-if="!ticket.__creating"
      :class="STATUS_META[ticket.status as TicketStatus].tone"
      :name="STATUS_META[ticket.status as TicketStatus].icon"
      weight="medium"
      class="mt-px size-4.5" />

    <span v-if="ticket.is_unread" class="text-blue-500">●</span>

    <div v-if="!ticket.__creating" class="flex min-w-0 flex-1 flex-col space-y-1 text-left">
      <div class="flex items-start justify-between gap-4">
        <span class="min-w-0 flex-1 truncate font-semibold" :class="ticket.is_unread ? 'text-black' : 'text-black/70'">
          {{ ticket.title }}
        </span>

        <div class="flex h-5 shrink-0 items-center space-x-2.5">
          <div v-if="ticket.attachment_count > 0" class="inline-flex items-center gap-1">
            <UiSystemIcon name="paperclip" weight="medium" class="size-3.5 text-black/45" />
          </div>

          <div
            v-if="ticket.comment_count > 0"
            class="inline-flex items-center gap-1 rounded-full bg-black/4 px-1.5 py-0.5 text-[11px] font-medium text-black/45 ring-1 ring-black/8 ring-inset">
            <UiSystemIcon name="ellipsis.bubble" weight="medium" class="size-3" />
            {{ ticket.comment_count }}
          </div>

          <UiAvatar
            v-if="ticket.assigned_to_user"
            :path="ticket.assigned_to_user.avatar_path"
            :name="`${ticket.assigned_to_user.first_name ?? ''} ${ticket.assigned_to_user.last_name ?? ''}`.trim()"
            size="3xs"
            class="size-4.5" />
        </div>
      </div>

      <div class="flex items-center justify-between gap-4 text-xs font-medium text-black/45">
        <div class="flex items-center gap-1.5 whitespace-nowrap">
          <span v-if="actionBadge" class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset" :class="actionBadge.cls">
            {{ actionBadge.label }}
          </span>
          <span v-if="ticket.priority === 'urgent'" class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="PRIORITY_META.urgent.tone">{{
            PRIORITY_META.urgent.label
          }}</span>
          <span>#{{ ticket.number }}</span>
          <span class="text-[3px]">●</span>
          <div>{{ ticket.created_by_user?.first_name }} {{ ticket.created_by_user?.last_name }}</div>
          <span class="text-[3px]">●</span>
          <NuxtTime locale="tr-TR" :datetime="ticket.created_at" relative />
        </div>
      </div>
    </div>
    <TicketsSidebarCreatingSkeleton v-else />
  </div>
</template>
