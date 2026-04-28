<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { me } = useWorkspace();
const { mergeFiles, dropFile, addComment } = useTickets();
const { ticketAttachmentMaxSize } = useFileStorage();

const drafts = useState<Record<string, { body: string; files: File[] }>>("tickets:commentDrafts", () => ({}));
const ticketId = computed(() => String(props.ticket?.id ?? ""));
const draft = computed(() => (drafts.value[ticketId.value] ??= { body: "", files: [] }));
const editor = ref<any | null>(null);

const hasOversizedFiles = computed(() => draft.value.files.some((file) => file.size > ticketAttachmentMaxSize));

const onFiles = (event: Event) => {
  const input = event.target as HTMLInputElement;
  draft.value.files = mergeFiles(draft.value.files, Array.from(input.files ?? []));
  input.value = "";
};

const submit = async () => {
  if (!props.ticket?.id) return;

  const message = draft.value.body.trim();
  if (!message) return;

  const pickedFiles = [...draft.value.files];
  drafts.value[ticketId.value] = { body: "", files: [] };

  await addComment({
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
        <LazyUiEditor :key="ticketId" ref="editor" v-model="draft.body" placeholder="ek bilgi, güncelleme veya not paylaşın..." :ui="{ base: 'min-h-15 p-0 sm:p-0' }" />

        <div class="mt-3 flex min-w-0 items-end">
          <div class="w-full min-w-0 flex-1">
            <UiAttachmentList :items="draft.files" @remove="draft.files = dropFile(draft.files, $event.index)" />
          </div>

          <div class="flex items-center justify-end space-x-2">
            <button
              type="button"
              :class="[
                'inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 transition hover:text-black',
                editor?.isTaskListActive ? 'bg-black/5 text-black' : 'text-black/50',
              ]"
              title="Görev listesi"
              @mousedown.prevent
              @click="editor?.toggleTaskList?.()">
              <UIcon name="i-lucide-list-checks" class="size-5" />
            </button>
            <label
              :class="[
                'inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 transition hover:text-black',
                draft.files.length ? 'bg-black/5 text-black' : 'text-black/50',
              ]">
              <UiSystemIcon name="paperclip" weight="medium" class="size-5" />
              <input type="file" multiple class="hidden" @change="onFiles" />
            </label>
            <button
              :class="['button px-2', !hasOversizedFiles && draft.body.trim().length ? 'bg-blue-500' : 'bg-blue-300']"
              :disabled="hasOversizedFiles || !draft.body.trim().length"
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
