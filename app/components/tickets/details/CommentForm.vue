<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { me, users } = useWorkspace();
const { dropFile, addComment, patchActive, update, optimisticResort } = useTickets();

const drafts = useState<Record<string, { body: string; files: File[] }>>("tickets:commentDrafts", () => ({}));
const ticketId = computed(() => String(props.ticket?.id ?? ""));
const draft = computed(() => (drafts.value[ticketId.value] ??= { body: "", files: [] }));
const draftFiles = computed({
  get: () => draft.value.files,
  set: (files: File[]) => {
    draft.value.files = files;
  },
});
const editor = ref<any | null>(null);
const dropzone = useTemplateRef<{ onFiles: (e: Event) => void }>("dropzone");

const submit = async () => {
  if (!props.ticket?.id) return;

  const message = draft.value.body.trim();
  if (!message) return;

  const mentionedUserIds = editor.value?.getMentionedUserIds?.() ?? [];
  const pickedFiles = [...draft.value.files];
  drafts.value[ticketId.value] = { body: "", files: [] };

  await addComment({
    ticketId: String(props.ticket.id),
    body: message,
    files: pickedFiles,
    actor: me.value,
    mentionedUserIds,
  });
};

const dropdownOpen = ref(false);

const ACTIONS = {
  toOpen: { label: "Talebi geri aç", description: "Talebi yeniden açık duruma al", status: "open", icon: STATUS_META.open.icon },
  toInProgress: { label: "Çalışmaya Başla", description: "Talep üzerinde aktif olarak çalışılıyor", status: "in_progress", icon: STATUS_META.in_progress.icon },
  toInProgressBack: { label: "Çalışmaya geri dön", description: "Talebi tekrar işleme al", status: "in_progress", icon: STATUS_META.in_progress.icon },
  toResolved: { label: "Tamamlandı işaretle", description: "Sorun çözüldü, onay bekleniyor", status: "resolved", icon: STATUS_META.resolved.icon },
  toClosed: { label: "Onayla ve Kapat", description: "Talep onaylandı ve kapatıldı", status: "closed", icon: STATUS_META.closed.icon },
} as const;

const currentStatus = computed(() => props.ticket?.status ?? "open");
const isCreator = computed(() => me.value?.auth_user_id === props.ticket?.created_by);

const primaryAction = computed(() => {
  const s = currentStatus.value;
  const creator = isCreator.value;
  if (s === "open") return ACTIONS.toInProgress;
  if (s === "in_progress") return ACTIONS.toResolved;
  if (s === "resolved") return creator ? ACTIONS.toClosed : ACTIONS.toResolved;
  return creator ? ACTIONS.toClosed : ACTIONS.toOpen; // closed
});

const statusIconColor = (status: string) => {
  const meta = STATUS_META[status as keyof typeof STATUS_META];
  return meta?.menuIconClass?.split(" ")[0] ?? "text-zinc-500";
};

const dropdownItems = computed(() => {
  const s = currentStatus.value;
  const creator = isCreator.value;
  switch (s) {
    case "open":
      return [{ ...ACTIONS.toInProgress, selected: true }, { ...ACTIONS.toResolved, selected: false }, ...(creator ? [{ ...ACTIONS.toClosed, selected: false }] : [])];
    case "in_progress":
      return [{ ...ACTIONS.toOpen, selected: false }, { ...ACTIONS.toResolved, selected: true }, ...(creator ? [{ ...ACTIONS.toClosed, selected: false }] : [])];
    case "resolved":
    case "closed":
      return [{ ...ACTIONS.toOpen, selected: false }, { ...ACTIONS.toInProgressBack, selected: false }, ...(creator ? [{ ...ACTIONS.toClosed, selected: true }] : [])];
    default:
      return [];
  }
});

const updateStatus = async (targetStatus: string) => {
  if (!props.ticket || props.ticket.status === targetStatus) return;
  dropdownOpen.value = false;

  patchActive({
    status: targetStatus,
    events: [
      ...(props.ticket.events || []),
      {
        id: `local-${crypto.randomUUID()}`,
        __key: `status-${crypto.randomUUID()}`,
        type: "status_changed",
        actor_id: me.value?.auth_user_id ?? me.value?.id ?? props.ticket.created_by_user?.auth_user_id ?? null,
        created_at: new Date().toISOString(),
        data: { from: props.ticket.status, to: targetStatus },
      },
    ],
  });

  const rollback = optimisticResort(String(props.ticket.id), targetStatus);
  try {
    await update({ status: targetStatus }, props.ticket.id);
  } catch {
    rollback();
  }
};
</script>

<template>
  <section class="flex min-w-0 space-x-4">
    <UiAvatar :path="me?.avatar_path" :name="`${me?.first_name ?? ''} ${me?.last_name ?? ''}`.trim()" size="xl" />

    <div class="mt-2 flex min-w-0 flex-1 flex-col space-y-4">
      <p class="font-semibold">Yorum yaz</p>

      <div class="ticket-comment relative max-w-full min-w-0 bg-white">
        <UiAttachmentList :items="draft.files" modal @remove="draft.files = dropFile(draft.files, $event.index)" />

        <LazyUiEditor
          :key="ticketId"
          ref="editor"
          v-model="draft.body"
          placeholder="ek bilgi, güncelleme veya not paylaşın..."
          :users="users"
          :ui="{ base: 'min-h-20 px-3 pt-3 sm:px-3 sm:pt-3' }" />

        <div class="flex items-center justify-between p-3">
          <div class="flex items-center space-x-2">
            <UTooltip :delay-duration="0" :content="{ side: 'top' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Görev listesi">
              <button
                type="button"
                :class="[
                  'inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 transition hover:text-black',
                  editor?.isTaskListActive ? 'bg-black/5 text-black' : 'text-black/50',
                ]"
                @mousedown.prevent
                @click="editor?.toggleTaskList?.()">
                <UIcon name="i-lucide-list-checks" class="size-4.5" />
              </button>
            </UTooltip>
            <UTooltip :delay-duration="0" :content="{ side: 'top' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Dosya ekle">
              <label
                :class="[
                  'inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 transition hover:text-black',
                  draft.files.length ? 'bg-black/5 text-black' : 'text-black/50',
                ]">
                <UiSystemIcon name="paperclip" weight="medium" class="size-4.5" />
                <input type="file" multiple class="hidden" @change="dropzone?.onFiles" />
              </label>
            </UTooltip>
            <UTooltip :delay-duration="0" :content="{ side: 'top' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Kişi etiketle">
              <button
                type="button"
                class="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-black/50 transition hover:text-black"
                @mousedown.prevent
                @click="editor?.insertMention?.()">
                <UiSystemIcon name="at" weight="medium" class="size-4.5" />
              </button>
            </UTooltip>
            <UiAiTextEditor v-model="draft.body" plain />
          </div>
          <div class="flex items-center space-x-2">
            <div class="flex overflow-hidden rounded-full border border-black/10 text-black shadow-xs select-none">
              <button
                type="button"
                class="flex cursor-pointer items-center gap-1.5 px-2 py-1.5 font-medium transition hover:bg-black/5 active:scale-95"
                @click="updateStatus(primaryAction.status)">
                <UiSystemIcon :name="primaryAction.icon" weight="medium" :class="['size-4 shrink-0', statusIconColor(primaryAction.status)]" />
                {{ primaryAction.label }}
              </button>
              <span class="w-px self-stretch bg-black/10" />
              <UPopover v-model:open="dropdownOpen" :content="{ align: 'end' }" :ui="{ content: 'rounded-2xl shadow-card' }">
                <UTooltip :delay-duration="0" :content="{ side: 'top' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Durum seç">
                  <button type="button" class="flex cursor-pointer items-center justify-center px-2 py-1.5 pr-2.5 text-black/60 transition hover:bg-black/5 active:scale-95">
                    <UIcon name="i-akar-icons-triangle-down-fill" :class="['size-3.5 transition-transform duration-150', dropdownOpen ? 'rotate-180' : '']" />
                  </button>
                </UTooltip>
                <template #content>
                  <div class="min-w-44 p-1.5">
                    <button
                      v-for="item in dropdownItems"
                      :key="item.status"
                      type="button"
                      :class="[
                        'flex w-full cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2 transition hover:bg-black/5',
                        item.selected ? 'text-zinc-900' : 'text-zinc-600',
                      ]"
                      @click="updateStatus(item.status)">
                      <UiSystemIcon :name="item.icon" weight="medium" :class="['mt-px size-4 shrink-0', statusIconColor(item.status)]" />
                      <span class="flex-1 text-left font-medium">
                        <span :class="['block leading-snug', item.selected ? 'font-semibold' : '']">{{ item.label }}</span>
                        <span class="block text-xs leading-snug text-zinc-400">{{ item.description }}</span>
                      </span>
                    </button>
                  </div>
                </template>
              </UPopover>
            </div>

            <UTooltip :delay-duration="0" :content="{ side: 'top' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Gönder">
              <button :class="['button px-2', draft.body.trim().length ? 'bg-blue-500' : 'bg-blue-300']" :disabled="!draft.body.trim().length" @click="submit">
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
