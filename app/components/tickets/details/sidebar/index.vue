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
  <aside
    class="flex min-w-0 items-center gap-2 @max-3xl:col-start-2 @max-3xl:row-start-2 @3xl:sticky @3xl:top-6 @3xl:mt-4 @3xl:flex-col @3xl:items-stretch @3xl:gap-5 @3xl:self-start">
    <section class="flex gap-2 @3xl:flex-col @3xl:gap-2.5">
      <TicketsDetailsSidebarMeta :ticket="ticket" />
    </section>

    <section class="ml-auto flex gap-2 @3xl:ml-0 @3xl:flex-col @3xl:gap-2.5">
      <TicketsDetailsSidebarActions @feedback="sendFeedback" @delete="deleteTicket" />
    </section>

    <TicketsDetailsSidebarAttachments :ticket="ticket" />
  </aside>
</template>
