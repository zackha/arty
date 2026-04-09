<script setup lang="ts">
useAppTitle("Talepler");

const { detail, useTicketDetail } = useTickets();

useTicketDetail();
</script>

<template>
  <Transition name="page" mode="out-in">
    <div class="flex h-full w-full">
      <TicketsSidebar />
      <TicketsDetails :ticket="detail" />
    </div>
  </Transition>
</template>
