<script setup lang="ts">
useAppTitle("Talepler");

const { ticket, useDetail } = useTickets();

const detail = useDetail();
</script>

<template>
  <Transition name="page" mode="out-in">
    <div class="flex h-full w-full">
      <TicketsSidebar />
      <TicketsDetails :pending="detail.pending.value" :ticket="ticket" />
    </div>
  </Transition>
</template>
