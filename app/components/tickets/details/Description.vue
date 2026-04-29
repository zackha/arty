<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { me } = useWorkspace();
const { patchActive, removeAttachmentFromTicket, update } = useTickets();

const body = ref("");
const editing = ref(false);
const historyOpen = ref(false);
const canEdit = computed(() => Boolean(props.ticket?.created_by && [me.value?.auth_user_id, me.value?.id].includes(props.ticket.created_by)));

watchEffect(() => {
  if (editing.value) return;
  body.value = props.ticket?.description ?? "";
});

const updated = computed(() => {
  let last: { from: string; updatedAt: string } | null = null;

  for (const item of props.ticket?.events || []) {
    if (item.type !== "updated" || !item.data?.description) continue;

    last = {
      from: item.data.description.from ?? "",
      updatedAt: item.created_at ?? "",
    };
  }

  return last;
});

const startEdit = () => {
  if (!canEdit.value) return;
  body.value = props.ticket?.description ?? "";
  editing.value = true;
};

const cancelEdit = () => {
  editing.value = false;
  body.value = props.ticket?.description ?? "";
};

const save = async () => {
  if (!props.ticket || !canEdit.value) return;

  const from = props.ticket.description ?? null;
  const to = body.value;

  if (from === to) {
    editing.value = false;
    return;
  }

  patchActive({
    description: to,
    events: [
      ...(props.ticket.events || []),
      {
        id: `local-${crypto.randomUUID()}`,
        __key: `description-${crypto.randomUUID()}`,
        type: "updated",
        actor_id: me.value?.auth_user_id ?? me.value?.id ?? props.ticket.created_by_user?.auth_user_id ?? null,
        created_at: new Date().toISOString(),
        data: { description: { from } },
      },
    ],
  });

  editing.value = false;
  await update({ description: to }, props.ticket.id);
};

const toggleTask = async (index: number, checked: boolean) => {
  if (!props.ticket || !canEdit.value) return;

  let seen = -1;
  body.value = (props.ticket.description ?? "").replace(/^(\s*[-*+]\s+\[)[ xX](\])/gm, (match: string, start: string, end: string) => {
    seen++;
    return seen === index ? `${start}${checked ? "x" : " "}${end}` : match;
  });
  await save();
};

const removeAttachment = async (attachment: any) => {
  if (!props.ticket?.id || !canEdit.value || !attachment?.id || !confirm("Dosyayı silmek istiyor musun?")) return;
  await removeAttachmentFromTicket(String(props.ticket.id), String(attachment.id));
};

const menuItems = computed(() => [
  [
    {
      label: "Düzenle",
      icon: "i-akar-icons-pencil",
      disabled: editing.value,
      onSelect: startEdit,
    },
  ],
]);
</script>

<template>
  <article class="flex space-x-4">
    <UiAvatar size="xl" :path="ticket?.created_by_user?.avatar_path" :name="`${ticket?.created_by_user?.first_name ?? ''} ${ticket?.created_by_user?.last_name ?? ''}`.trim()" />

    <div class="ticket-description flex-1 overflow-auto">
      <header class="flex items-center justify-between gap-2 px-4 py-2">
        <p class="space-x-2">
          <span class="font-semibold">{{ ticket?.created_by_user?.first_name }} {{ ticket?.created_by_user?.last_name }}</span>

          <span class="text-black/40">
            <NuxtTime locale="tr-TR" :datetime="ticket?.created_at" relative />

            <span v-if="updated?.from"> • </span>

            <button v-if="updated?.from" class="cursor-pointer underline" @click="historyOpen = true">düzenlendi</button>

            <UModal v-model:open="historyOpen" title="Önceki açıklama" :ui="{ content: 'max-w-lg' }">
              <template #content>
                <section class="space-y-4 p-5">
                  <header class="flex items-center justify-between gap-3">
                    <div>
                      <p class="font-semibold">Önceki açıklama</p>
                      <NuxtTime v-if="updated?.updatedAt" locale="tr-TR" class="text-xs text-black/40" :datetime="updated.updatedAt" relative />
                    </div>

                    <UButton icon="i-lucide-x" color="neutral" variant="ghost" aria-label="Kapat" @click="historyOpen = false" />
                  </header>

                  <UiMarkdown :value="updated?.from" class="max-h-[60vh] overflow-auto rounded-xl border border-black/10 p-4" />
                </section>
              </template>
            </UModal>
          </span>
        </p>

        <UDropdownMenu v-if="canEdit" :items="menuItems" :content="{ align: 'end', side: 'bottom', sideOffset: 6 }">
          <UButton icon="i-akar-icons-more-horizontal" size="xs" class="cursor-pointer" variant="ghost" color="neutral" />
        </UDropdownMenu>
      </header>

      <div class="flex w-full shrink-0 flex-col overflow-hidden rounded-t-xl border-t border-black/10 bg-white">
        <template v-if="editing">
          <LazyUiEditor v-model="body" placeholder="Açıklama yazın..." :ui="{ base: 'p-4 sm:p-4' }" />

          <div class="flex justify-end gap-2 p-3 pt-0">
            <button class="button bg-black/40 px-3.5" @click="cancelEdit">İptal</button>
            <button class="button bg-blue-500 px-3.5" @click="save">Kaydet</button>
          </div>
        </template>

        <template v-else>
          <UiMarkdown :value="ticket?.description" class="p-4" :interactive-checklist="canEdit" @checklist-change="toggleTask" />
          <div v-if="ticket?.attachments?.length" class="p-3 pt-0">
            <UiAttachmentList :items="ticket.attachments" :removable="canEdit" @remove="removeAttachment($event.item)" />
          </div>
        </template>
      </div>
    </div>
  </article>
</template>

<style scoped>
.ticket-description {
  border-radius: 12px;
  box-shadow:
    0 0px 0px 1px rgba(0, 0, 0, 0.06),
    0 1px 1px -0.5px rgba(0, 0, 0, 0.06),
    0 3px 3px -1.5px rgba(0, 0, 0, 0.06);
}
</style>
