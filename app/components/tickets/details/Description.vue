<script setup lang="ts">
import type { EditorToolbarItem } from "@nuxt/ui";

const props = defineProps<{
  ticket?: any;
}>();

const { me } = useWorkspace();
const { updateDetail, patchTicket } = useTickets();

const body = ref("");
const editing = ref(false);
const editorToolbarItems: EditorToolbarItem[][] = [
  [
    { kind: "mark", mark: "bold", icon: "i-solar-text-bold-bold" },
    { kind: "mark", mark: "italic", icon: "i-solar-text-italic-bold" },
    { kind: "link", icon: "i-solar-link-round-bold" },
    { kind: "bulletList", icon: "i-solar-checklist-bold" },
  ],
];

watchEffect(() => {
  if (editing.value) return;
  body.value = props.ticket?.description ?? "";
});

const updated = computed(() => {
  let last: { from?: string | null; updatedAt?: string } | null = null;

  for (const item of props.ticket?.timeline || []) {
    if (item.type !== "updated" || !item.data?.description) continue;

    last = {
      from: item.data.description.from ?? null,
      updatedAt: item.created_at ?? "",
    };
  }

  return last;
});

const startEdit = () => {
  body.value = props.ticket?.description ?? "";
  editing.value = true;
};

const cancelEdit = () => {
  editing.value = false;
  body.value = props.ticket?.description ?? "";
};

const save = async () => {
  if (!props.ticket) return;

  const from = props.ticket.description ?? null;
  const to = body.value;

  if (from === to) {
    editing.value = false;
    return;
  }

  updateDetail({
    description: to,
    timeline: [
      ...(props.ticket.timeline || []),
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
  await patchTicket({ description: to }, props.ticket.id);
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

            <UPopover v-if="updated?.from" mode="hover" :ui="{ content: 'max-w-sm rounded-xl ' }">
              <template #content>
                <div class="space-y-1 p-3">
                  <UEditor :model-value="updated?.from" content-type="markdown" :editable="false" :ui="{ base: 'p-0 text-[10px] [&_p]:leading-5 *:my-2 sm:p-0' }" />
                  <NuxtTime v-if="updated?.updatedAt" locale="tr-TR" class="flex justify-end text-[10px] font-medium text-black/60" :datetime="updated.updatedAt" relative />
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

      <div class="flex w-full shrink-0 flex-col overflow-hidden rounded-t-xl border-t border-black/10 bg-white">
        <template v-if="editing">
          <UEditor v-slot="{ editor }" v-model="body" content-type="markdown" placeholder="Açıklama yazın..." :ui="{ base: 'p-4 sm:p-4' }">
            <UEditorToolbar :editor="editor" :items="editorToolbarItems" layout="bubble" />
          </UEditor>

          <div class="flex justify-end gap-2 p-3 pt-0">
            <button class="button bg-black/40 px-3.5" @click="cancelEdit">İptal</button>
            <button class="button bg-blue-500 px-3.5" @click="save">Kaydet</button>
          </div>
        </template>

        <template v-else>
          <UEditor :model-value="ticket?.description" content-type="markdown" :editable="false" :ui="{ base: 'p-4 sm:p-4' }" />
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
