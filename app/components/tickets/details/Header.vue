<script setup lang="ts">
defineProps<{
  ticket?: any;
}>();
</script>

<template>
  <!-- In line with the cards, past their avatars. The properties stand here only while the pane is too narrow for their
       own column (see index). -->
  <header class="flex flex-col gap-3.5 pl-14">
    <TicketsDetailsTitleField :ticket="ticket" />
    <TicketsDetailsProperties :ticket="ticket" class="@3xl:hidden" />
  </header>
</template>
