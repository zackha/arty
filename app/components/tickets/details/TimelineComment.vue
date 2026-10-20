<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
  item?: any;
  updated?: Array<{ from: string; updatedAt: string; actorId: string }>;
  isNew?: boolean;
}>();

const { me, users } = useWorkspace();
const { patchActive, removeCommentAttachment, updateComment, deleteComment, refreshActiveDetail } = useTickets();

const editing = ref(false);
const body = ref("");

const commentId = computed(() => String(props.item?.data?.commentId ?? props.item?.id ?? ""));

watchEffect(() => {
  if (editing.value) return;
  body.value = props.item?.data?.message ?? "";
});

const startEdit = () => {
  editing.value = true;
};

const cancelEdit = () => {
  editing.value = false;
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

  const localId = crypto.randomUUID();
  patchActive({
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
        id: `local-${localId}`,
        __key: `comment-updated-${localId}`,
        type: "comment_updated",
        actor_id: me.value?.auth_user_id ?? null,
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

  try {
    await updateComment(String(props.ticket.id), commentId.value, to);
  } catch {
    push.error("Yorum güncellenemedi");
    await refreshActiveDetail();
  }
};

const toggleTask = async (index: number, checked: boolean) => {
  if (!props.ticket || !commentId.value) return;

  let seen = -1;
  body.value = (props.item?.data?.message ?? "").replace(/^(\s*[-*+]\s+\[)[ xX](\])/gm, (match: string, start: string, end: string) => {
    seen++;
    return seen === index ? `${start}${checked ? "x" : " "}${end}` : match;
  });
  await save();
};

const removeComment = async () => {
  if (!props.ticket || !commentId.value || !confirm("Yorumu silmek istiyor musun?")) return;

  patchActive({
    comments: (props.ticket.comments || []).filter((entry: any) => String(entry.data?.commentId ?? entry.id ?? "") !== commentId.value),
    events: (props.ticket.events || []).filter((entry: any) => !(entry.type === "comment_updated" && String(entry.data?.commentId ?? "") === commentId.value)),
    comment_attachments: Object.fromEntries(Object.entries(props.ticket.comment_attachments || {}).filter(([key]) => key !== commentId.value)),
  });

  try {
    await deleteComment(String(props.ticket.id), commentId.value);
  } catch {
    push.error("Yorum silinemedi");
    await refreshActiveDetail();
  }
};

const removeAttachment = async (attachment: any) => {
  if (!props.ticket || !commentId.value || !confirm("Dosyayı silmek istiyor musun?")) return;
  await removeCommentAttachment(String(props.ticket.id), commentId.value, attachment);
};
</script>

<template>
  <article class="flex min-w-0 space-x-4">
    <UPopover v-if="item?.actor_id" mode="hover" :content="{ side: 'right', align: 'start' }" :ui="{ content: 'shadow-card w-71 ring-0 rounded-3xl overflow-hidden' }">
      <UiAvatar
        class="cursor-pointer"
        size="xl"
        :path="ticket?.user_map?.[item?.actor_id]?.avatar_path"
        :name="`${ticket?.user_map?.[item?.actor_id]?.first_name ?? ''} ${ticket?.user_map?.[item?.actor_id]?.last_name ?? ''}`.trim()" />
      <template #content>
        <UiPersonCard :user-id="item.actor_id" />
      </template>
    </UPopover>

    <div class="ticket-comment min-w-0 flex-1 overflow-hidden" :class="isNew ? 'border border-blue-400' : ''">
      <header class="flex items-center justify-between gap-2 px-4 py-2">
        <div class="flex items-center space-x-2">
          <span class="font-semibold">{{ ticket?.user_map?.[item?.actor_id]?.first_name }} {{ ticket?.user_map?.[item?.actor_id]?.last_name }}</span>

          <div class="flex items-center space-x-1.5 text-black/40">
            <UTooltip :delay-duration="0" :content="{ side: 'top' }">
              <NuxtTime locale="tr-TR" :datetime="item?.created_at" relative class="cursor-pointer" />
              <template #content>
                <NuxtTime locale="tr-TR" :datetime="item?.created_at" year="numeric" month="long" day="numeric" hour="2-digit" minute="2-digit" />
              </template>
            </UTooltip>

            <span v-if="updated?.length" class="text-[10px]"> • </span>

            <TicketsDetailsEditHistoryPopover v-if="updated?.length" :history="updated" :ticket="ticket" :created-at="item?.created_at" :created-by-id="item?.actor_id" />

            <TicketsDetailsViewCount
              v-if="ticket?.views?.length"
              :views="ticket.views"
              :since="item?.created_at ?? ''"
              :user-map="ticket?.user_map"
              :exclude-user-id="item?.actor_id"
              separator />
          </div>
        </div>

        <UPopover arrow :content="{ align: 'center', side: 'bottom', sideOffset: 4 }" :ui="{ content: 'rounded-xl shadow-card ring-0 overflow-hidden' }">
          <UButton icon="i-akar-icons-more-horizontal" size="xs" class="cursor-pointer" variant="ghost" color="neutral" />
          <template #content>
            <div class="space-y-0.5 p-1.5">
              <button class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition hover:bg-black/5" @click="startEdit">
                <UIcon name="i-akar-icons-pencil" class="size-3.5 shrink-0 text-black/50" />
                Düzenle
              </button>
              <button class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-red-500 transition hover:bg-red-50" @click="removeComment">
                <UIcon name="i-akar-icons-trash-can" class="size-3.5 shrink-0" />
                Sil
              </button>
            </div>
          </template>
        </UPopover>
      </header>

      <div class="flex w-full min-w-0 shrink-0 flex-col overflow-hidden rounded-t-xl border-t border-black/10 bg-white">
        <template v-if="editing">
          <LazyUiEditor v-model="body" placeholder="Yorum yazın..." :users="users" :ui="{ base: 'p-4 sm:p-4' }" />

          <div v-if="ticket?.comment_attachments?.[item?.data?.commentId]?.length" class="p-3 pt-0">
            <UiAttachmentList :items="ticket.comment_attachments[item.data.commentId]" @remove="removeAttachment($event.item)" />
          </div>

          <div class="flex justify-end gap-2 p-3 pt-0">
            <button class="button bg-black/40 px-3.5" @click="cancelEdit">İptal</button>
            <button class="button bg-blue-500 px-3.5" @click="save">Kaydet</button>
          </div>
        </template>

        <template v-else>
          <UiMarkdown :value="item?.data?.message" class="p-4" :interactive-checklist="true" @checklist-change="toggleTask" />
          <div v-if="ticket?.comment_attachments?.[item?.data?.commentId]?.length" class="p-3 pt-0">
            <UiAttachmentList :items="ticket.comment_attachments[item.data.commentId]" :removable="false" />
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
