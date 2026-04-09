<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
  item?: any;
  updated?: {
    from?: string;
    updatedAt?: string;
  };
}>();

const { me } = useWorkspace();
const { updateDetail, deleteCommentAttachment } = useTickets();

const editing = ref(false);
const body = ref("");

const commentId = computed(() => String(props.item?.data?.commentId ?? props.item?.id ?? ""));

watchEffect(() => {
  if (editing.value) return;
  body.value = props.item?.data?.message ?? "";
});

const startEdit = () => {
  body.value = props.item?.data?.message ?? "";
  editing.value = true;
};

const cancelEdit = () => {
  editing.value = false;
  body.value = props.item?.data?.message ?? "";
};

const save = async () => {
  if (!props.ticket || !commentId.value) return;

  const from = props.item?.data?.message ?? "";
  const to = body.value;

  if (from === to) {
    editing.value = false;
    return;
  }

  const updatedAt = new Date().toISOString();

  updateDetail({
    comments: [
      ...(props.ticket.comments || []).map((entry: any) => {
        const entryId = String(entry.data?.commentId ?? entry.id ?? "");
        if (entryId !== commentId.value) return entry;
        return {
          ...entry,
          data: {
            ...(entry.data || {}),
            message: to,
          },
          updated_at: updatedAt,
        };
      }),
    ],
    events: [
      ...(props.ticket.events || []),
      {
        id: `local-${crypto.randomUUID()}`,
        __key: `comment-updated-${crypto.randomUUID()}`,
        type: "comment_updated",
        actor_id: me.value?.auth_user_id ?? me.value?.id ?? props.item?.actor_id ?? null,
        created_at: updatedAt,
        data: {
          commentId: commentId.value,
          from,
          updatedAt,
        },
      },
    ],
  });

  editing.value = false;

  await $fetch(`/api/tickets/${props.ticket.id}/comment/${commentId.value}`, {
    method: "PATCH",
    body: { body: to },
  });
};

const removeComment = async () => {
  if (!props.ticket || !commentId.value || !confirm("Yorumu silmek istiyor musun?")) return;

  updateDetail({
    comments: (props.ticket.comments || []).filter((entry: any) => String(entry.data?.commentId ?? entry.id ?? "") !== commentId.value),
    events: (props.ticket.events || []).filter((entry: any) => !(entry.type === "comment_updated" && String(entry.data?.commentId ?? "") === commentId.value)),
    comment_attachments: Object.fromEntries(
      Object.entries(props.ticket.comment_attachments || {}).filter(([key]) => key !== commentId.value && key !== String(props.item?.id ?? "")),
    ),
    comment_count: Math.max(0, Number(props.ticket.comment_count ?? 0) - 1),
  });

  await $fetch(`/api/tickets/${props.ticket.id}/comment/${commentId.value}`, { method: "DELETE" });
};

const removeAttachment = async (attachment: any) => {
  if (!props.ticket || !commentId.value || !confirm("Dosyayı silmek istiyor musun?")) return;
  await deleteCommentAttachment(String(props.ticket.id), commentId.value, attachment);
};

const menuItems = computed(() => [
  [
    {
      label: "Düzenle",
      icon: "i-akar-icons-pencil",
      onSelect: startEdit,
    },
    {
      label: "Sil",
      icon: "i-akar-icons-trash-can",
      color: "error" as const,
      onSelect: removeComment,
    },
  ],
]);
</script>

<template>
  <article class="flex min-w-0 space-x-4">
    <UiAvatar
      size="xl"
      :path="ticket?.user_map?.[item?.actor_id]?.avatar_path"
      :name="`${ticket?.user_map?.[item?.actor_id]?.first_name ?? ''} ${ticket?.user_map?.[item?.actor_id]?.last_name ?? ''}`.trim()" />

    <div class="ticket-comment min-w-0 flex-1 overflow-hidden">
      <header class="flex items-center justify-between gap-2 px-4 py-2">
        <p class="min-w-0 space-x-2">
          <span class="font-semibold">{{ ticket?.user_map?.[item?.actor_id]?.first_name }} {{ ticket?.user_map?.[item?.actor_id]?.last_name }}</span>

          <span class="text-black/40">
            <NuxtTime locale="tr-TR" :datetime="item?.created_at" relative />

            <span v-if="updated?.from"> • </span>

            <UPopover v-if="updated?.from" mode="hover" :ui="{ content: 'max-w-sm rounded-xl ' }">
              <template #content>
                <div class="space-y-1 p-3">
                  <UiMarkdownPreview :value="updated?.from" ui="compact" />
                  <NuxtTime
                    v-if="updated?.updatedAt"
                    locale="tr-TR"
                    class="flex justify-end text-[10px] font-medium text-black/60"
                    :datetime="updated.updatedAt || item?.created_at"
                    relative />
                </div>
              </template>

              <span class="cursor-pointer underline">düzenlendi</span>
            </UPopover>
          </span>
        </p>

        <UDropdownMenu :items="menuItems" :content="{ align: 'end', side: 'bottom', sideOffset: 6 }">
          <UButton icon="i-akar-icons-more-horizontal" size="xs" class="cursor-pointer" variant="ghost" color="neutral" />
        </UDropdownMenu>
      </header>

      <div class="flex w-full min-w-0 shrink-0 flex-col overflow-hidden rounded-t-xl border-t border-black/10 bg-white">
        <template v-if="editing">
          <LazyUiMarkdownEditor v-model="body" placeholder="Yorum yazın..." :ui="{ base: 'p-4 sm:p-4' }" />

          <div class="flex justify-end gap-2 p-3 pt-0">
            <button class="button bg-black/40 px-3.5" @click="cancelEdit">İptal</button>
            <button class="button bg-blue-500 px-3.5" @click="save">Kaydet</button>
          </div>
        </template>

        <template v-else>
          <UiMarkdownPreview :value="item?.data?.message" />
          <div v-if="ticket?.comment_attachments?.[item?.data?.commentId]?.length" class="p-3 pt-0">
            <UiAttachmentList :items="ticket.comment_attachments[item.data.commentId]" @remove="removeAttachment($event.item)" />
          </div>
        </template>
      </div>
    </div>
  </article>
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
