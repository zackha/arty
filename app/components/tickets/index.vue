<script setup lang="ts">
useAppTitle("Talepler");

const { detail, useTicketDetail } = useTickets();

const ticketDetail = useTicketDetail();
</script>

<template>
  <Transition name="page" mode="out-in">
    <div class="flex h-full w-full">
      <TicketsSidebar />
      <TicketsDetails :pending="ticketDetail.pending.value" :ticket="detail" />
    </div>
  </Transition>
</template>
