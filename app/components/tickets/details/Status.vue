<script setup lang="ts">
defineProps<{
  ticket?: any;
}>();
</script>

<template>
  <div class="flex gap-2 px-14">
    <p class="button gap-1.5 px-2" :class="STATUS_META[ticket?.status as TicketStatus]?.tab">
      <UiSystemIcon :name="STATUS_META[ticket?.status as TicketStatus]?.icon" weight="medium" class="size-4" />
      <span class="pr-1">{{ STATUS_META[ticket?.status as TicketStatus]?.label }}</span>
    </p>

    <p
      v-if="ticket?.priority === 'urgent'"
      class="flex items-center justify-center gap-1.5 rounded-full bg-red-100 px-2.5 py-1.5 font-semibold text-red-600 ring ring-red-600 ring-inset">
      <UIcon :name="PRIORITY_META[ticket.priority as TicketPriority]?.icon" class="size-4" />
      <span class="pr-0.5">{{ PRIORITY_META[ticket.priority as TicketPriority]?.label }}</span>
    </p>
  </div>
</template>
