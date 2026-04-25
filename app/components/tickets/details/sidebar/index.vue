<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { me } = useWorkspace();
const { list, ticket, mergeFiles, dropFile, uploadDetailAttachments, removeAttachmentFromTicket, select } = useTickets();
const { ticketAttachmentMaxSize } = useFileStorage();

const attachmentFiles = ref<File[]>([]);

const hasOversizedAttachmentFiles = computed(() => attachmentFiles.value.some((file) => file.size > ticketAttachmentMaxSize));
const canDelete = computed(() => Boolean(props.ticket?.created_by && [me.value?.auth_user_id, me.value?.id].includes(props.ticket.created_by)));

const onAttachmentFiles = (event: Event) => {
  const input = event.target as HTMLInputElement;
  attachmentFiles.value = mergeFiles(attachmentFiles.value, Array.from(input.files ?? []));
  input.value = "";
};

const uploadAttachments = async () => {
  if (!props.ticket?.id || !attachmentFiles.value.length) return;

  const files = [...attachmentFiles.value];
  attachmentFiles.value = [];

  await uploadDetailAttachments(String(props.ticket.id), files, me.value);
};

const deleteAttachment = async (attachmentId: string) => {
  if (!props.ticket?.id || !confirm("Dosyayı silmek istiyor musun?")) return;
  await removeAttachmentFromTicket(String(props.ticket.id), attachmentId);
};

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

    <section v-if="ticket?.attachments?.length || attachmentFiles.length" class="flex flex-col space-y-2.5">
      <TicketsDetailsSidebarAttachments
        :ticket="ticket"
        :files="attachmentFiles"
        :oversized="hasOversizedAttachmentFiles"
        @remove:pending="attachmentFiles = dropFile(attachmentFiles, $event)"
        @clear="attachmentFiles = []"
        @upload="uploadAttachments"
        @remove:uploaded="deleteAttachment(String($event))" />
    </section>

    <section class="flex flex-col space-y-2.5">
      <TicketsDetailsSidebarActions :can-delete="canDelete" @files="onAttachmentFiles" @feedback="sendFeedback" @delete="deleteTicket" />
    </section>
  </aside>
</template>
