<script setup lang="ts">
useAppTitle("Talepler");

const route = useRoute();
const { ticket, useDetail, select, list } = useTickets();

const detail = useDetail();

watchEffect(() => {
  const number = route.params.number as string | undefined;
  if (!number) return;
  const found = list.value.find((t) => String(t.number) === String(number));
  if (found) select(found.id);
});
</script>

<template>
  <Transition name="page" mode="out-in">
    <div class="flex h-full w-full">
      <TicketsSidebar />
      <TicketsDetails :pending="detail.pending.value" :ticket="ticket" />
    </div>
  </Transition>
</template>
