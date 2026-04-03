<script setup lang="ts">
const props = defineProps<{
  ticket: any;
}>();

const { selectedId, setSelectedId } = useTickets();

const active = computed(() => String(selectedId.value ?? "") === String(props.ticket?.id ?? ""));

const select = () => {
  if (props.ticket?.__creating) return;
  setSelectedId(String(props.ticket.id));
};
</script>

<template>
  <div
    class="hover:bg-desert-storm-50 border-desert-storm-100 flex w-full cursor-pointer gap-2.5 border-t px-4 py-5 pe-4.5 transition last:border-b"
    :class="active ? 'bg-desert-storm-50' : ''"
    @click="select">
    <UiSystemIcon :class="STATUS_META[ticket.status as TicketStatus].tone" :name="STATUS_META[ticket.status as TicketStatus].icon" weight="medium" class="-mt-px size-5.5" />

    <div class="flex min-w-0 flex-1 flex-col space-y-1 text-left">
      <div class="flex items-start justify-between gap-2">
        <span v-if="!ticket.__creating" class="min-w-0 flex-1 font-semibold">
          <span>{{ ticket.title }}</span>
        </span>

        <div v-else class="flex flex-1 flex-col gap-1">
          <span class="h-3.5 w-full animate-pulse rounded bg-black/10"></span>
          <span class="h-3.5 w-1/2 animate-pulse rounded bg-black/10"></span>
        </div>

        <div class="flex h-5 shrink-0 items-center space-x-2.5">
          <div v-if="ticket.attachment_count > 0" class="inline-flex items-center gap-1">
            <UiSystemIcon name="paperclip" weight="medium" class="size-3.5 text-black/40" />
          </div>

          <div v-if="ticket.comment_count > 0" class="inline-flex items-center gap-1">
            <UiSystemIcon name="ellipsis.bubble" weight="medium" class="size-3.5 text-black/40" />
            <span class="text-black/40">{{ ticket.comment_count }}</span>
          </div>

          <UiSystemIcon v-if="ticket.priority === 'urgent'" :name="PRIORITY_META.urgent.icon" :class="PRIORITY_META.urgent.tab" weight="medium" class="size-4" />
        </div>
      </div>

      <div class="flex items-center justify-between gap-4 text-xs font-medium text-black/50">
        <div class="flex items-center gap-1.75 whitespace-nowrap">
          <span class="text-black/50">#{{ ticket.number }}</span>
          <span class="text-[3px]">●</span>
          <div>{{ ticket.created_by_user?.first_name }} {{ ticket.created_by_user?.last_name }}</div>
          <span class="text-[3px]">●</span>
          <NuxtTime locale="tr-TR" :datetime="ticket.created_at" relative />
        </div>
      </div>
    </div>
  </div>
</template>
