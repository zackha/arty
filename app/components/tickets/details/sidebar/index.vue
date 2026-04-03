<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { me } = useWorkspace();
const { addAttachments, removeAttachment, uploadDetailAttachments, deleteAttachment: deleteDetailAttachment } = useTickets();
const { ticketAttachmentMaxSize } = useFileStorage();

const attachmentFiles = ref<File[]>([]);

const hasOversizedAttachmentFiles = computed(() => attachmentFiles.value.some((file) => file.size > ticketAttachmentMaxSize));

const onAttachmentFiles = (event: Event) => {
  const input = event.target as HTMLInputElement;
  attachmentFiles.value = addAttachments(attachmentFiles.value, Array.from(input.files ?? []));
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
  await deleteDetailAttachment(String(props.ticket.id), attachmentId);
};

const sendFeedback = () => window.open("mailto:zckhtln@icloud.com?subject=Skarp%20Geri%20Bildirim&body=Geri%20bildiriminizi%20buraya%20yazabilirsiniz.", "_blank");

const deleteTicket = () => confirm("Talebi silmek istiyor musun?");
</script>

<template>
  <aside class="sticky top-6 flex w-2/7 flex-col self-start">
    <TicketsDetailsSidebarMeta :ticket="ticket" />

    <TicketsDetailsSidebarAttachments
      :ticket="ticket"
      :files="attachmentFiles"
      :oversized="hasOversizedAttachmentFiles"
      @remove:pending="attachmentFiles = removeAttachment(attachmentFiles, $event)"
      @clear="attachmentFiles = []"
      @upload="uploadAttachments"
      @remove:uploaded="deleteAttachment(String($event))" />

    <TicketsDetailsSidebarSeenBy :ticket="ticket" />

    <TicketsDetailsSidebarActions @files="onAttachmentFiles" @feedback="sendFeedback" @delete="deleteTicket" />
  </aside>
</template>
