<script setup lang="ts">
defineProps<{
  ticket?: any;
}>();
</script>

<template>
  <header class="flex flex-col space-y-3">
    <TicketsDetailTitleField :ticket="ticket" />
    <TicketsDetailStatusBadges :ticket="ticket" />
  </header>
</template>
