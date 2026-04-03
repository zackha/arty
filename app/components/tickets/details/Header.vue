<script setup lang="ts">
defineProps<{
  ticket?: any;
}>();
</script>

<template>
  <header class="flex flex-col space-y-3">
    <TicketsDetailsTitleField :ticket="ticket" />
    <TicketsDetailsStatus :ticket="ticket" />
  </header>
</template>
