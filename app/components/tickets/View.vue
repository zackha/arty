<script setup lang="ts">
useSeoMeta({ title: "Talepler" });

const { detail, useTicketDetail } = useTickets();

const ticketDetail = useTicketDetail();
const ticketPending = computed(() => ticketDetail.pending.value && !detail.value);
</script>

<template>
  <Transition name="page" mode="out-in">
    <div class="flex h-full w-full">
      <TicketsSidebar />
      <TicketsDetailPane :pending="ticketPending" :ticket="detail" />
    </div>
  </Transition>
</template>
