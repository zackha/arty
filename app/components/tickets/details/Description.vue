<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { me, users } = useWorkspace();
const { patchActive, removeAttachmentFromTicket, update, refreshActiveDetail } = useTickets();

const body = ref("");
const editing = ref(false);

watchEffect(() => {
  if (editing.value) return;
  body.value = props.ticket?.description ?? "";
});

const history = computed<Array<{ from: string; updatedAt: string; actorId: string }>>(() =>
  (props.ticket?.events || [])
    .filter((e: any) => e.type === "updated" && e.data?.description)
    .map((e: any) => ({ from: e.data.description.from ?? "", updatedAt: e.created_at ?? "", actorId: e.actor_id ?? "" }))
    .reverse(),
);

const startEdit = () => {
  editing.value = true;
};

const cancelEdit = () => {
  editing.value = false;
};

const save = async () => {
  if (!props.ticket) return;

  const from = props.ticket.description ?? null;
  const to = body.value;

  if (from === to) {
    editing.value = false;
    return;
  }

  const localId = crypto.randomUUID();
  patchActive({
    description: to,
    events: [
      ...(props.ticket.events || []),
      {
        id: `local-${localId}`,
        __key: `description-${localId}`,
        type: "updated",
        actor_id: me.value?.auth_user_id ?? null,
        created_at: new Date().toISOString(),
        data: { description: { from } },
      },
    ],
  });

  editing.value = false;
  try {
    await update({ description: to }, props.ticket.id);
  } catch {
    push.error("Açıklama güncellenemedi");
    await refreshActiveDetail();
  }
};

const toggleTask = async (index: number, checked: boolean) => {
  if (!props.ticket) return;

  let seen = -1;
  body.value = (props.ticket.description ?? "").replace(/^(\s*[-*+]\s+\[)[ xX](\])/gm, (match: string, start: string, end: string) => {
    seen++;
    return seen === index ? `${start}${checked ? "x" : " "}${end}` : match;
  });
  await save();
};

const removeAttachment = async (attachment: any) => {
  if (!props.ticket?.id || !attachment?.id || !confirm("Dosyayı silmek istiyor musun?")) return;
  await removeAttachmentFromTicket(String(props.ticket.id), String(attachment.id));
};
</script>

<template>
  <article class="flex space-x-4">
    <UPopover
      v-if="ticket?.created_by_user?.auth_user_id"
      mode="hover"
      :content="{ side: 'right', align: 'start' }"
      :ui="{ content: 'shadow-card w-71 ring-0 rounded-3xl overflow-hidden' }">
      <UiAvatar
        class="cursor-pointer"
        size="xl"
        :path="ticket?.created_by_user?.avatar_path"
        :name="`${ticket?.created_by_user?.first_name ?? ''} ${ticket?.created_by_user?.last_name ?? ''}`.trim()" />
      <template #content>
        <UiPersonCard :user-id="ticket.created_by_user.auth_user_id" />
      </template>
    </UPopover>

    <div class="ticket-description flex-1 overflow-auto">
      <header class="flex items-center justify-between gap-2 px-4 py-2">
        <div class="flex items-center space-x-2">
          <span class="font-semibold">{{ ticket?.created_by_user?.first_name }} {{ ticket?.created_by_user?.last_name }}</span>
          <div class="flex items-center space-x-1.5 text-black/40">
            <UTooltip :delay-duration="0" :content="{ side: 'top' }">
              <NuxtTime locale="tr-TR" :datetime="ticket?.created_at" relative class="cursor-pointer" />
              <template #content>
                <NuxtTime locale="tr-TR" :datetime="ticket?.created_at" year="numeric" month="long" day="numeric" hour="2-digit" minute="2-digit" />
              </template>
            </UTooltip>

            <span v-if="history.length" class="text-[10px]"> • </span>

            <TicketsDetailsEditHistoryPopover
              v-if="history.length"
              :history="history"
              :ticket="ticket"
              :created-at="ticket?.created_at"
              :created-by-id="ticket?.created_by_user?.auth_user_id" />

            <TicketsDetailsViewCount
              v-if="ticket?.views?.length"
              :views="ticket.views"
              :since="ticket.created_at ?? ''"
              :user-map="ticket?.user_map"
              :exclude-user-id="ticket?.created_by_user?.auth_user_id"
              separator />
          </div>
        </div>

        <UPopover arrow :content="{ align: 'center', side: 'bottom', sideOffset: 4 }" :ui="{ content: 'rounded-xl shadow-card ring-0 overflow-hidden' }">
          <UButton icon="i-akar-icons-more-horizontal" size="xs" class="cursor-pointer" variant="ghost" color="neutral" />
          <template #content>
            <div class="space-y-0.5 p-1.5">
              <button
                :disabled="editing"
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition hover:bg-black/5 disabled:opacity-40"
                @click="startEdit">
                <UIcon name="i-akar-icons-pencil" class="size-3.5 shrink-0 text-black/50" />
                Düzenle
              </button>
            </div>
          </template>
        </UPopover>
      </header>

      <div class="flex w-full shrink-0 flex-col overflow-hidden rounded-t-xl border-t border-black/10 bg-white">
        <template v-if="editing">
          <LazyUiEditor v-model="body" :users="users" placeholder="Açıklama yazın..." :ui="{ base: 'p-4 sm:p-4' }" />

          <div v-if="ticket?.attachments?.length" class="p-3 pt-0">
            <UiAttachmentList :items="ticket.attachments" @remove="removeAttachment($event.item)" />
          </div>

          <div class="flex justify-end gap-2 p-3 pt-0">
            <button class="button bg-black/40 px-3.5" @click="cancelEdit">İptal</button>
            <button class="button bg-blue-500 px-3.5" @click="save">Kaydet</button>
          </div>
        </template>

        <template v-else>
          <UiMarkdown :value="ticket?.description" class="p-4" :interactive-checklist="true" @checklist-change="toggleTask" />
          <div v-if="ticket?.attachments?.length" class="p-3 pt-0">
            <UiAttachmentList :items="ticket.attachments" :removable="false" />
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
