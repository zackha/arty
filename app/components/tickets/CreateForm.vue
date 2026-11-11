<script setup lang="ts">
// The new ticket form, in the "Yeni Talep" modal (TicketsCreate) and the desktop app's quick ticket window
// (pages/quick-ticket.vue). It fills useTickets' draft; sending it is the parent's, on submit. The button and Cmd/Ctrl+Enter
// (caught before the editor would take it as a line break) send it, or open what is still to be chosen. A pasted
// screenshot is attached.
// ready: the editor, loaded on its own, can be typed into.
const emit = defineEmits<{ (e: "submit"): void; (e: "ready"): void }>();
const { newDraft: draft } = useTickets();
const { activeUsers: users, userMap } = useWorkspace();
const { platform } = useDesktopPlatform();
const dropzone = useTemplateRef<{ onFiles: (e: Event) => void; onPaste: (e: ClipboardEvent) => void }>("dropzone");
const editor = useTemplateRef<{ focus: () => void }>("editor");

const sendKey = platform === "mac" ? "⌘↵" : "Ctrl+↵";

const assigneeUser = computed(() => userMap.value.get(draft.value.assignedTo));
const priorityItem = computed(() => PRIORITY_ITEMS.find((item) => item.value === draft.value.priority));

const assigneeOpen = ref(false);
const priorityOpen = ref(false);
const canSubmit = computed(() => draft.value.description.trim().length > 0 && !!draft.value.assignedTo && !!draft.value.priority);

// A required field waits dashed; once a send finds it empty it turns red, until it's chosen
const tried = ref(false);
const missingUi = { base: "bg-red-50/60 ring-red-300", placeholder: "text-red-600", leadingIcon: "text-red-500" };
const fieldUi = (filled: boolean) => (filled ? {} : tried.value ? missingUi : { base: "shadow-none ring-0 outline-1 -outline-offset-1 outline-dashed outline-black/25" });

const submit = () => {
  tried.value = !canSubmit.value;
  if (canSubmit.value) emit("submit");
  else if (!draft.value.description.trim()) editor.value?.focus();
  else if (!draft.value.assignedTo) assigneeOpen.value = true;
  else priorityOpen.value = true;
};

const onKeydown = (e: KeyboardEvent) => {
  if (e.key !== "Enter" || !(e.metaKey || e.ctrlKey) || e.isComposing) return;
  e.preventDefault();
  submit();
};

// With the priority menu open, 1–4 choose in its order
defineShortcuts(
  Object.fromEntries(
    PRIORITY_ITEMS.map((item, i) => [
      String(i + 1),
      () => {
        if (!priorityOpen.value) return;
        draft.value.priority = item.value as TicketPriority;
        priorityOpen.value = false;
      },
    ]),
  ),
);

defineExpose({ focus: () => editor.value?.focus() });
</script>

<template>
  <div class="relative flex max-h-screen flex-col overflow-hidden" @keydown.capture="onKeydown" @paste.capture="dropzone?.onPaste">
    <div class="min-h-0 flex-1 overflow-y-auto">
      <!-- In a window of fixed height (the quick ticket's) the text fills what is left, so the files sit on the footer -->
      <div class="flex min-h-full w-full flex-col">
        <LazyUiEditor
          ref="editor"
          v-model="draft.description"
          autofocus
          :users="users"
          placeholder="Sorunu ya da isteğinizi anlatın… Başlığı Arty çıkarır."
          :ui="{ root: 'flex flex-1 flex-col', content: 'flex flex-col', base: 'min-h-36 flex-1 pt-3 p-4 sm:p-4 sm:pt-3' }"
          @mount="emit('ready')" />
        <UiAttachmentDraft v-model="draft.files" class="pb-3" />
      </div>
    </div>

    <div class="flex shrink-0 items-center justify-between gap-3 border-t border-black/5 bg-black/1 p-3">
      <div class="flex min-w-0 items-center gap-2">
        <TicketsAssigneeSelect
          v-model="draft.assignedTo"
          v-model:open="assigneeOpen"
          class="min-w-0"
          :placeholder="tried ? 'Sorumlu seçin' : 'Sorumlu'"
          icon="i-solar-user-circle-bold"
          :content="{ align: 'start' }"
          :ui="fieldUi(!!draft.assignedTo)">
          <template #leading="{ ui }">
            <UiAvatar v-if="assigneeUser" :user="assigneeUser" :class="ui.leadingAvatar()" :size="ui.leadingAvatarSize()" />
          </template>
        </TicketsAssigneeSelect>

        <USelectMenu
          v-model="draft.priority"
          v-model:open="priorityOpen"
          class="shrink-0"
          value-key="value"
          :items="PRIORITY_ITEMS"
          :search-input="false"
          :placeholder="tried ? 'Öncelik seçin' : 'Öncelik'"
          :content="{ align: 'start' }"
          :ui="fieldUi(!!draft.priority)">
          <!-- Empty, the alert stands for the field in the placeholder's colour -->
          <template #leading="{ ui }">
            <UiSystemIcon
              data-slot="leadingIcon"
              :name="priorityItem?.icon ?? PRIORITY_META.urgent.icon"
              weight="bold"
              :class="priorityItem ? ['size-4', priorityItem.ui.itemLeadingIcon] : ui.leadingIcon({ class: tried && missingUi.leadingIcon })" />
          </template>
          <template #item-leading="{ item, ui }">
            <UiSystemIcon :name="item.icon" weight="bold" :class="ui.itemLeadingIcon({ class: item.ui.itemLeadingIcon })" />
          </template>
          <template #item-trailing="{ index }">
            <span class="text-xs text-black/35 tabular-nums">{{ index + 1 }}</span>
          </template>
        </USelectMenu>
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <UTooltip :content="{ side: 'top' }" text="Dosya ekle">
          <label class="tool-button" :class="{ on: draft.files.length > 0 }">
            <UiSystemIcon name="paperclip" weight="medium" class="size-4.5" />
            <input type="file" multiple class="hidden" @change="dropzone?.onFiles" />
          </label>
        </UTooltip>
        <UiAiTextEditor v-model="draft.description" />
        <button type="button" class="button ml-1 gap-2 bg-blue-500 pr-2 pl-3.5" @click="submit">
          Talep oluştur
          <span class="rounded-md bg-white/20 px-1.5 text-xs font-medium">{{ sendKey }}</span>
        </button>
      </div>
    </div>

    <UiAttachmentDropzone ref="dropzone" v-model="draft.files" fixed />
  </div>
</template>
