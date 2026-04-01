<script setup lang="ts">
defineProps<{
  tickets: any[];
}>();
</script>

<template>
  <TransitionGroup name="shrink" tag="div" class="relative flex flex-col">
    <TicketsSidebarListItem v-for="ticket in tickets" :key="ticket.id" :ticket="ticket" />
  </TransitionGroup>
</template>

<style scoped>
.shrink-move,
.shrink-enter-active,
.shrink-leave-active {
  transition: all 0.5s cubic-bezier(0.55, 0, 0.1, 1);
}

.shrink-enter-from,
.shrink-leave-to {
  opacity: 0;
  transform: scale(0.75) translateY(25%);
}

.shrink-leave-active {
  position: absolute;
}
</style>
