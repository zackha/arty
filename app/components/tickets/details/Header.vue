<script setup lang="ts">
defineProps<{
  ticket?: any;
}>();
</script>

<template>
  <!-- Its parts are cells of the detail grid. -->
  <header class="contents">
    <TicketsDetailsTitleField :ticket="ticket" class="col-span-full" />
    <TicketsDetailsStatus :ticket="ticket" class="@3xl:col-span-full" />
  </header>
</template>
