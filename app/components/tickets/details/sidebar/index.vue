<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { me } = useWorkspace();
const { list, ticket, select } = useTickets();

const canDelete = computed(() => Boolean(props.ticket?.created_by && [me.value?.auth_user_id, me.value?.id].includes(props.ticket.created_by)));

const sendFeedback = () => window.open("mailto:destek@arty.so?subject=Arty%20Geri%20Bildirim&body=Geri%20bildiriminizi%20buraya%20yazabilirsiniz.", "_blank");

const deleteTicket = async () => {
  if (!props.ticket?.id || !canDelete.value || !confirm("Talebi kalıcı olarak silmek istiyor musun?")) return;
  const id = String(props.ticket.id);
  await $fetch(`/api/tickets/${id}`, { method: "DELETE" });
  list.value = list.value.filter((t) => t.id !== id);
  select(null);
};
</script>

<template>
  <aside class="sticky top-6 flex w-2/7 flex-col space-y-5 self-start">
    <section class="flex flex-col space-y-2.5">
      <TicketsDetailsSidebarMeta :ticket="ticket" />
    </section>

    <section v-if="ticket?.seen_by?.length" class="flex flex-col space-y-2.5">
      <TicketsDetailsSidebarSeenBy :ticket="ticket" />
    </section>

    <section class="flex flex-col space-y-2.5">
      <TicketsDetailsSidebarActions :can-delete="canDelete" @feedback="sendFeedback" @delete="deleteTicket" />
    </section>
  </aside>
</template>
