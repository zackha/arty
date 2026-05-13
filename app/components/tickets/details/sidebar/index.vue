<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { ticket, removeFromList, remove, refreshList } = useTickets();

const sendFeedback = () => window.open("mailto:destek@arty.so?subject=Arty%20Geri%20Bildirim&body=Geri%20bildiriminizi%20buraya%20yazabilirsiniz.", "_blank");

const deleteTicket = async () => {
  if (!props.ticket?.id || !confirm("Talebi kalıcı olarak silmek istiyor musun?")) return;
  const id = String(props.ticket.id);
  removeFromList(id);
  await navigateTo("/");
  try {
    await remove(id);
  } catch {
    push.error("Talep silinemedi");
    await refreshList();
  }
};
</script>

<template>
  <aside class="sticky top-6 flex w-2/7 flex-col space-y-5 self-start">
    <section class="flex flex-col space-y-2.5">
      <TicketsDetailsSidebarMeta :ticket="ticket" />
    </section>

    <section class="flex flex-col space-y-2.5">
      <TicketsDetailsSidebarActions @feedback="sendFeedback" @delete="deleteTicket" />
    </section>
  </aside>
</template>
