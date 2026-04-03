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
  <section class="flex space-x-4">
    <UiAvatar :path="me?.avatar_path" :name="`${me?.first_name ?? ''} ${me?.last_name ?? ''}`.trim()" size="xl" class="border border-zinc-200" />

    <div class="mt-2 flex flex-1 flex-col space-y-4">
      <p class="font-semibold">Yorum yaz</p>

      <div class="ticket-comment overflow-auto rounded-lg bg-white p-3">
        <UTextarea
          v-model="body"
          placeholder="ek bilgi, güncelleme veya not paylaşın..."
          :rows="3"
          autoresize
          variant="none"
          :ui="{ base: 'p-0 placeholder:text-black/30' }"
          class="w-full" />

        <div class="mt-1.5 flex items-end">
          <div class="w-full flex-1 space-y-2 text-black/60">
            <UiAttachmentList :items="files" muted @remove="files = removeAttachment(files, $event.index)" />
          </div>

          <div class="flex items-center justify-end space-x-4">
            <label class="inline-flex cursor-pointer">
              <UiSystemIcon name="paperclip" weight="medium" class="size-4.5 text-black/50 transition hover:text-black" />
              <input type="file" multiple class="hidden" @change="onFiles" />
            </label>

            <UButton icon="i-akar-icons-arrow-up" size="sm" :disabled="hasOversizedFiles || !body.trim().length" @click="submit" class="cursor-pointer rounded-full" />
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
