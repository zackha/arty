<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { me, activeUsers: users, userMap } = useWorkspace();
const { addComment, changeActive, closerOf, drafts } = useTickets();

const ticketId = computed(() => String(props.ticket?.id ?? ""));

// Yan etki computed dışında: ticketId değiştiğinde draft entry yoksa oluştur.
watch(
  ticketId,
  (id) => {
    if (id && !drafts.value[id]) drafts.value[id] = { body: "", files: [] };
  },
  { immediate: true },
);
const draft = computed(() => drafts.value[ticketId.value] ?? { body: "", files: [] });
const draftFiles = computed({
  get: () => draft.value.files,
  set: (files: File[]) => {
    draft.value.files = files;
  },
});
const editor = ref<any | null>(null);
const dropzone = useTemplateRef<{ onFiles: (e: Event) => void }>("dropzone");

// `status`: the step the comment goes with ("Yorumla ve kapat")
const submit = async (status?: TicketStatus) => {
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
    status,
  });
};

// The person's next step, as on GitHub: whoever closes the ticket (closerOf) closes, approves or reopens it; everyone
// else moves the work on. The ticket's own status is never a step, and any other status is the status chip's.
const REOPEN = { status: "open", label: "Geri aç" } as const;
const closer = computed(() => closerOf(props.ticket));
const steps = computed<{ status: TicketStatus; label: string }[]>(() => {
  const status = props.ticket?.status;
  if (me.value?.auth_user_id === closer.value) {
    if (status === "closed") return [REOPEN];
    return status === "resolved" ? [REOPEN, { status: "closed", label: "Onayla ve kapat" }] : [{ status: "closed", label: "Kapat" }];
  }
  if (status === "open") return [{ status: "in_progress", label: "Çalışmaya başla" }];
  if (status === "in_progress") return [{ status: "resolved", label: "Tamamlandı olarak işaretle" }];
  return [];
});
// Done and waiting for whoever closes it: their first name
const awaiting = computed(() => (props.ticket?.status === "resolved" && me.value?.auth_user_id !== closer.value ? userMap.value.get(closer.value ?? "")?.first_name : null));

// With a comment written, a step sends it too
const WITH_COMMENT: Record<TicketStatus, string> = {
  open: "Yorumla ve geri aç",
  in_progress: "Yorumla ve başla",
  resolved: "Yorumla ve tamamla",
  closed: "Yorumla ve kapat",
};
const hasText = computed(() => Boolean(draft.value.body.trim()));

// A double click is one step: its second click would land on the step that has just taken this one's place (Kapat,
// then Geri aç). A key press has no click count and always counts.
const step = (status: TicketStatus, event: MouseEvent) => {
  if (event.detail > 1) return;
  void (hasText.value ? submit(status) : changeActive("status", status));
};
</script>

<template>
  <section class="flex min-w-0 space-x-4">
    <UiAvatar :user="me" size="xl" />

    <div class="mt-2 flex min-w-0 flex-1 flex-col space-y-4">
      <p class="font-semibold">Yorum yaz</p>

      <div class="ticket-comment relative max-w-full min-w-0 bg-white">
        <UiAttachmentDraft v-model="draftFiles" />

        <LazyUiEditor
          :key="ticketId"
          ref="editor"
          v-model="draft.body"
          placeholder="ek bilgi, güncelleme veya not paylaşın..."
          :users="users"
          :ui="{ base: 'min-h-20 px-3 pt-3 sm:px-3 sm:pt-3' }" />

        <div class="flex items-center justify-between p-3">
          <div class="flex items-center space-x-2">
            <UTooltip :content="{ side: 'top' }" text="Görev listesi">
              <button type="button" class="tool-button" :class="{ on: editor?.isTaskListActive }" @mousedown.prevent @click="editor?.toggleTaskList?.()">
                <UIcon name="i-lucide-list-checks" class="size-4.5" />
              </button>
            </UTooltip>
            <UTooltip :content="{ side: 'top' }" text="Dosya ekle">
              <label class="tool-button" :class="{ on: draft.files.length > 0 }">
                <UiSystemIcon name="paperclip" weight="medium" class="size-4.5" />
                <input type="file" multiple class="hidden" @change="dropzone?.onFiles" />
              </label>
            </UTooltip>
            <UTooltip :content="{ side: 'top' }" text="Kişi etiketle">
              <button type="button" class="tool-button" @mousedown.prevent @click="editor?.insertMention?.()">
                <UiSystemIcon name="at" weight="medium" class="size-4.5" />
              </button>
            </UTooltip>
            <UiAiTextEditor v-model="draft.body" />
          </div>
          <div class="flex items-center gap-2">
            <span v-if="awaiting" class="text-sm whitespace-nowrap text-black/40">{{ awaiting }} onaylayacak</span>
            <button v-for="item in steps" :key="item.status" type="button" :class="TICKET_CHIP_BUTTON" @click="step(item.status, $event)">
              <UiSystemIcon :name="STATUS_META[item.status].icon" weight="medium" class="size-4" :class="STATUS_META[item.status].tone" />
              {{ hasText ? WITH_COMMENT[item.status] : item.label }}
            </button>

            <UTooltip :content="{ side: 'top' }" text="Gönder">
              <button :class="['button px-2', hasText ? 'bg-blue-500' : 'bg-blue-300']" :disabled="!hasText" @click="submit()">
                <UiSystemIcon name="arrow.left" weight="bold" class="size-4 rotate-90 py-2.5" />
              </button>
            </UTooltip>
          </div>
        </div>

        <UiAttachmentDropzone ref="dropzone" v-model="draftFiles" to="#ticket-detail-main" />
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
