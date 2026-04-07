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

    <p v-if="ticket?.priority === 'urgent'" class="button gap-1.5 px-2" :class="PRIORITY_META[ticket.priority as TicketPriority]?.tab">
      <UiSystemIcon :name="PRIORITY_META[ticket.priority as TicketPriority]?.icon" weight="medium" class="size-4" />
      <span class="pr-1">{{ PRIORITY_META[ticket.priority as TicketPriority]?.label }}</span>
    </p>
  </div>
</template>
