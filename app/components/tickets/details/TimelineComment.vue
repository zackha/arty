<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
  item?: any;
  updated?: {
    from?: string;
    updatedAt?: string;
  };
}>();

const { me, users } = useWorkspace();
const editEditor = ref<any | null>(null);
const { patchActive, removeCommentAttachment } = useTickets();

const editing = ref(false);
const body = ref("");
const historyOpen = ref(false);

const commentId = computed(() => String(props.item?.data?.commentId ?? props.item?.id ?? ""));
const isAuthor = computed(() => Boolean(props.item?.actor_id && [me.value?.auth_user_id, me.value?.id].includes(props.item.actor_id)));

watchEffect(() => {
  if (editing.value) return;
  body.value = props.item?.data?.message ?? "";
});

const startEdit = () => {
  if (!isAuthor.value) return;
  const nameToId = new Map(users.value.map((u) => [`${u.first_name ?? ""} ${u.last_name ?? ""}`.trim(), u.auth_user_id]));
  body.value = (props.item?.data?.message ?? "").replace(
    /@([\p{L}\p{M}][\p{L}\p{M}\s']{0,48}[\p{L}\p{M}]|[\p{L}\p{M}]+)/gu,
    (_: string, name: string) => {
      const id = nameToId.get(name);
      return id ? `[@ id="${id}" label="${name}"]` : `@${name}`;
    },
  );
  editing.value = true;
};

const cancelEdit = () => {
  editing.value = false;
  body.value = props.item?.data?.message ?? "";
};

const save = async () => {
  if (!props.ticket || !commentId.value || !isAuthor.value) return;

  const from = props.item?.data?.message ?? "";
  const to = body.value.replace(/\[@ id="[^"]*" label="([^"]*)"\]/g, "@$1");

  if (from === to) {
    editing.value = false;
    return;
  }

  const updatedAt = new Date().toISOString();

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

  const mentionedUserIds = editEditor.value?.getMentionedUserIds?.() ?? [];

  editing.value = false;

  await $fetch(`/api/tickets/${props.ticket.id}/comment/${commentId.value}`, {
    method: "PATCH",
    body: { body: to, mentionedUserIds },
  });
};

const toggleTask = async (index: number, checked: boolean) => {
  if (!props.ticket || !commentId.value || !isAuthor.value) return;

  let seen = -1;
  body.value = (props.item?.data?.message ?? "").replace(/^(\s*[-*+]\s+\[)[ xX](\])/gm, (match: string, start: string, end: string) => {
    seen++;
    return seen === index ? `${start}${checked ? "x" : " "}${end}` : match;
  });
  await save();
};

const removeComment = async () => {
  if (!props.ticket || !commentId.value || !isAuthor.value || !confirm("Yorumu silmek istiyor musun?")) return;

  patchActive({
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
  if (!props.ticket || !commentId.value || !isAuthor.value || !confirm("Dosyayı silmek istiyor musun?")) return;
  await removeCommentAttachment(String(props.ticket.id), commentId.value, attachment);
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

            <button v-if="updated?.from" class="cursor-pointer underline" @click="historyOpen = true">düzenlendi</button>

            <UModal v-model:open="historyOpen" title="Önceki yorum" :ui="{ content: 'max-w-lg' }">
              <template #content>
                <section class="space-y-4 p-5">
                  <header class="flex items-center justify-between gap-3">
                    <div>
                      <p class="font-semibold">Önceki yorum</p>
                      <NuxtTime v-if="updated?.updatedAt" locale="tr-TR" class="text-xs text-black/40" :datetime="updated.updatedAt || item?.created_at" relative />
                    </div>

                    <UButton icon="i-lucide-x" color="neutral" variant="ghost" aria-label="Kapat" @click="historyOpen = false" />
                  </header>

                  <UiMarkdown :value="updated?.from" class="max-h-[60vh] overflow-auto rounded-xl border border-black/10 p-4" />
                </section>
              </template>
            </UModal>
          </span>
        </p>

        <UDropdownMenu v-if="isAuthor" :items="menuItems" :content="{ align: 'end', side: 'bottom', sideOffset: 6 }">
          <UButton icon="i-akar-icons-more-horizontal" size="xs" class="cursor-pointer" variant="ghost" color="neutral" />
        </UDropdownMenu>
      </header>

      <div class="flex w-full min-w-0 shrink-0 flex-col overflow-hidden rounded-t-xl border-t border-black/10 bg-white">
        <template v-if="editing">
          <LazyUiEditor ref="editEditor" v-model="body" placeholder="Yorum yazın..." :users="users" :ui="{ base: 'p-4 sm:p-4' }" />

          <div class="flex justify-end gap-2 p-3 pt-0">
            <button class="button bg-black/40 px-3.5" @click="cancelEdit">İptal</button>
            <button class="button bg-blue-500 px-3.5" @click="save">Kaydet</button>
          </div>
        </template>

        <template v-else>
          <UiMarkdown :value="item?.data?.message" class="p-4" :interactive-checklist="isAuthor" @checklist-change="toggleTask" />
          <div v-if="ticket?.comment_attachments?.[item?.data?.commentId]?.length" class="p-3 pt-0">
            <UiAttachmentList :items="ticket.comment_attachments[item.data.commentId]" :removable="isAuthor" @remove="removeAttachment($event.item)" />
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
