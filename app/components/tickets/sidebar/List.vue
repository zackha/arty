<script setup lang="ts">
defineProps<{
  tickets: any[];
}>();
</script>

<template>
  <div class="flex flex-col">
    <TicketsSidebarItem v-for="ticket in tickets" :key="ticket.id" :ticket="ticket" />
  </div>
</template>
