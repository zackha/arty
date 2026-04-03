<script setup lang="ts">
defineProps<{
  tickets: any[];
}>();
</script>

<template>
  <TransitionGroup name="shrink" tag="div" class="relative flex flex-col">
    <TicketsSidebarItem v-for="ticket in tickets" :key="ticket.id" :ticket="ticket" />
  </TransitionGroup>
</template>
