<script setup lang="ts">
import type { SelectMenuItem } from "@nuxt/ui";

// The ticket's status, assignee, priority and files as chips, each opening its menu: in a row under the title, or in a
// `column` beside the thread.
const props = defineProps<{
  ticket?: any;
  column?: boolean;
}>();

const { userMap } = useWorkspace();
const { changeActive, canClose, closerOf } = useTickets();

// Worded for any ticket, a request or a note passed on, not only a problem to solve.
const STATUS_HINTS: Record<TicketStatus, string> = {
  open: "Henüz başlanmadı",
  in_progress: "Üzerinde çalışılıyor",
  resolved: "Gereği yapıldı, onay bekliyor",
  closed: "Onaylandı ve kapandı",
};

// Closing stays in the list for everyone; whoever may not close sees who does and, once the creator has left, why.
const lockReason = computed(() => {
  const creator = userMap.value.get(props.ticket?.created_by);
  const closer = closerOf(props.ticket);
  if (!creator?.deactivated_at) return closer ? `Talebi açan ${creator?.first_name ?? "kişi"} kapatır` : "Yönetici kapatır";
  const who = closer ? `sorumlu ${userMap.value.get(closer)?.first_name ?? "kişi"}` : "yönetici";
  return `${creator.first_name ?? "Talebi açan"} ayrıldığı için ${who} kapatır`;
});
const statusItems = computed(() =>
  (Object.keys(STATUS_HINTS) as TicketStatus[]).map((value) => {
    const locked = value === "closed" && props.ticket?.status !== "closed" && !canClose(props.ticket);
    return { value, label: STATUS_META[value].label, description: locked ? lockReason.value : STATUS_HINTS[value], disabled: locked } satisfies SelectMenuItem;
  }),
);
const statusMeta = computed(() => STATUS_META[(props.ticket?.status ?? "open") as TicketStatus]);
const status = computed({
  get: () => props.ticket?.status as TicketStatus,
  set: (value) => changeActive("status", value),
});

const assigneeUser = computed(() => props.ticket?.assigned_to_user);
const assignee = computed({
  get: () => (props.ticket?.assigned_to ?? "") as string,
  set: (value) => changeActive("assigned_to", value),
});

const priorityItem = computed(() => PRIORITY_ITEMS.find((item) => item.value === props.ticket?.priority));
const priority = computed({
  get: () => props.ticket?.priority as TicketPriority,
  set: (value) => changeActive("priority", value),
});

// The description's and the comments' files in timeline order, without the ones still uploading.
const files = computed<Attachment[]>(() =>
  [
    ...(props.ticket?.attachments ?? []),
    ...(props.ticket?.comments ?? []).flatMap((comment: any) => props.ticket.comment_attachments?.[comment.data?.commentId ?? comment.id] ?? []),
  ].filter((item) => item.path),
);
const images = computed(() => files.value.filter(isImageAttachment));
const viewing = ref<number | null>(null);
const openFile = (item: Attachment) => {
  if (isImageAttachment(item)) viewing.value = images.value.indexOf(item);
  else openAttachmentFile(item);
};

// Arty's down chevron, as in the list's group headers.
const chevron = { name: "chevron.right", weight: "bold", class: "size-2.5 rotate-90 text-black/40" } as const;
// Menus open 6px below a chip, shifted so their leading glyph (10px into them) falls on the chip's own. In the column,
// at the pane's right edge, they run left from the chip's right edge instead, as the files list always does (last of the
// chips), so they stay over the thread.
const END_MENU = { align: "end" as const, sideOffset: 6 };
const menuAt = (chipInset: number) => (props.column ? END_MENU : { align: "start" as const, sideOffset: 6, alignOffset: chipInset - 10 });
</script>

<template>
  <div class="flex" :class="column ? 'flex-col items-start gap-2.5' : 'flex-wrap items-center gap-2'">
    <USelectMenu
      v-model="status"
      value-key="value"
      :items="statusItems"
      :search-input="false"
      :content="menuAt(8)"
      :ui="{
        base: TICKET_CHIP_BUTTON,
        item: 'items-start',
        itemDescription: 'text-[0.8125rem]/4.5 text-black/60',
      }"
      :aria-label="`Durum: ${statusMeta.label}`">
      <UiSystemIcon :name="statusMeta.icon" weight="medium" class="size-4" :class="statusMeta.tone" />
      {{ statusMeta.label }}
      <UiSystemIcon v-bind="chevron" />
      <template #item-leading="{ item }">
        <UiSystemIcon :name="STATUS_META[item.value].icon" weight="medium" class="mt-0.5 size-4" :class="STATUS_META[item.value].tone" />
      </template>
    </USelectMenu>

    <TicketsAssigneeSelect
      v-model="assignee"
      :content="menuAt(6)"
      :ui="{ base: `${TICKET_CHIP_BUTTON} ps-1.5` }"
      :aria-label="assigneeUser ? `Sorumlu: ${personName(assigneeUser)}` : 'Sorumlu ata'">
      <UiAvatar v-if="assigneeUser" :user="assigneeUser" size="2xs" />
      <UiSystemIcon v-else name="plus.circle" weight="medium" class="size-5 text-black/60" />
      {{ assigneeUser ? personName(assigneeUser) : "Sorumlu ata" }}
      <UiSystemIcon v-bind="chevron" />
    </TicketsAssigneeSelect>

    <USelectMenu
      v-model="priority"
      value-key="value"
      :items="PRIORITY_ITEMS"
      :search-input="false"
      :content="menuAt(8)"
      :ui="{ base: TICKET_CHIP_BUTTON }"
      :aria-label="`Öncelik: ${priorityItem?.label}`">
      <UiSystemIcon v-if="priorityItem" :name="priorityItem.icon" weight="bold" class="size-4" :class="priorityItem.ui.itemLeadingIcon" />
      <span :class="{ 'text-red-600': priorityItem?.value === 'urgent' }">{{ priorityItem?.label }}</span>
      <UiSystemIcon v-bind="chevron" />
      <template #item-leading="{ item }">
        <UiSystemIcon :name="item.icon" weight="bold" class="size-4" :class="item.ui.itemLeadingIcon" />
      </template>
    </USelectMenu>

    <UPopover v-if="files.length" :content="END_MENU">
      <button type="button" :class="TICKET_CHIP_BUTTON" :aria-label="`Ekler: ${files.length}`">
        <UiSystemIcon name="paperclip" weight="medium" class="size-4 text-black/60" />
        <span class="tabular-nums">{{ files.length }} ek</span>
      </button>

      <template #content>
        <div class="w-72 p-1">
          <p class="px-2 pt-1.5 pb-1 text-xs font-medium text-black/40">Ekler · {{ files.length }}</p>
          <div class="max-h-[40vh] overflow-y-auto">
            <div v-for="item in files" :key="item.id" class="group flex items-center gap-1 rounded-lg p-1 hover:bg-black/5">
              <button type="button" class="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left" @click="openFile(item)">
                <img v-if="isImageAttachment(item)" :src="item.url ?? undefined" alt="" loading="lazy" class="size-8 shrink-0 rounded-md border border-black/10 object-cover" />
                <UiAttachmentIcon v-else :name="item.name" class="size-8" />
                <span class="min-w-0">
                  <span class="block truncate text-[0.8125rem] font-medium">{{ item.name }}</span>
                  <span class="block truncate text-xs text-black/40">{{
                    [userMap.get(item.uploader_id ?? "")?.first_name, formatFileSize(item.size)].filter(Boolean).join(" · ")
                  }}</span>
                </span>
              </button>
              <button
                type="button"
                :aria-label="`${item.name} indir`"
                class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-black/60 opacity-0 group-hover:opacity-100 hover:bg-black/5 hover:text-black focus-visible:opacity-100"
                @click="downloadAttachment(item)">
                <UiSystemIcon name="arrow.down.to.line" weight="medium" class="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </template>
    </UPopover>

    <UiAttachmentViewer v-model="viewing" :items="images" />
  </div>
</template>
