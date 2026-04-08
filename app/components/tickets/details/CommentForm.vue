<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { me } = useWorkspace();
const { addAttachments, removeAttachment, addDetailComment } = useTickets();
const { ticketAttachmentMaxSize } = useFileStorage();

const body = ref("");
const files = ref<File[]>([]);

const hasOversizedFiles = computed(() => files.value.some((file) => file.size > ticketAttachmentMaxSize));

const onFiles = (event: Event) => {
  const input = event.target as HTMLInputElement;
  files.value = addAttachments(files.value, Array.from(input.files ?? []));
  input.value = "";
};

const submit = async () => {
  if (!props.ticket?.id) return;

  const message = body.value.trim();
  if (!message) return;

  const pickedFiles = [...files.value];
  body.value = "";
  files.value = [];

  await addDetailComment({
    ticketId: String(props.ticket.id),
    body: message,
    files: pickedFiles,
    actor: me.value,
  });
};
</script>

<template>
  <section class="flex min-w-0 space-x-4">
    <UiAvatar :path="me?.avatar_path" :name="`${me?.first_name ?? ''} ${me?.last_name ?? ''}`.trim()" size="xl" />

    <div class="mt-2 flex min-w-0 flex-1 flex-col space-y-4">
      <p class="font-semibold">Yorum yaz</p>

      <div class="ticket-comment max-w-full min-w-0 bg-white p-3">
        <LazyUiMarkdownEditor v-model="body" placeholder="ek bilgi, güncelleme veya not paylaşın..." :ui="{ content: 'min-h-15', base: 'min-h-15 p-0 sm:p-0' }" />

        <div class="mt-3 flex min-w-0 items-end">
          <div class="w-full min-w-0 flex-1">
            <UiAttachmentList :items="files" @remove="files = removeAttachment(files, $event.index)" />
          </div>

          <div class="flex items-center justify-end space-x-4">
            <label class="inline-flex cursor-pointer">
              <UiSystemIcon name="paperclip" weight="medium" class="size-5 text-black/50 transition hover:text-black" />
              <input type="file" multiple class="hidden" @change="onFiles" />
            </label>
            <button
              :class="['button px-2', !hasOversizedFiles && body.trim().length ? 'bg-blue-500' : 'bg-blue-300']"
              :disabled="hasOversizedFiles || !body.trim().length"
              @click="submit">
              <UiSystemIcon name="arrow.left" weight="bold" class="size-4 rotate-90 py-2.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ticket-comment {
  border-radius: 12px;
  box-shadow:
    0 0px 0px 1px rgba(0, 0, 0, 0.06),
    0 1px 1px -0.5px rgba(0, 0, 0, 0.06),
    0 3px 3px -1.5px rgba(0, 0, 0, 0.06);
}
</style>
