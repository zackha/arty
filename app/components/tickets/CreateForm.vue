<script setup lang="ts">
// The new ticket form, in the "Yeni Talep" modal (TicketsCreate) and the desktop app's quick ticket window
// (pages/quick-ticket.vue). It fills useTickets' draft; sending it is the parent's, on submit. The button and Cmd/Ctrl+Enter
// (caught before the editor would take it as a line break) send it, or open what is still to be chosen. A pasted
// screenshot is attached.
// ready: the editor, loaded on its own, can be typed into.
import type { SelectMenuItem } from "@nuxt/ui";

const emit = defineEmits<{ (e: "submit"): void; (e: "ready"): void }>();
const { newDraft: draft } = useTickets();
const { me, activeUsers: users, userMap } = useWorkspace();
const { platform } = useDesktopPlatform();
const dropzone = useTemplateRef<{ onFiles: (e: Event) => void; onPaste: (e: ClipboardEvent) => void }>("dropzone");
const editor = useTemplateRef<{ focus: () => void }>("editor");

const sendKey = platform === "mac" ? "⌘↵" : "Ctrl+↵";

const priorityItems = Object.entries(PRIORITY_META).map(([value, meta]) => ({
  label: meta.label,
  value,
  icon: meta.icon,
  ui: { itemLeadingIcon: meta.menuIconClass },
})) satisfies SelectMenuItem[];

// The person's description (their role or department) stands to the right of the name, and search finds it too
const assigneeItems = computed(() =>
  users.value.map(
    (u) => ({ label: personName(u), value: u.auth_user_id, description: u.description ?? undefined, isSelf: u.auth_user_id === me.value?.auth_user_id }) satisfies SelectMenuItem,
  ),
);

const assigneeUser = computed(() => userMap.value.get(draft.value.assignedTo));
const priorityItem = computed(() => priorityItems.find((item) => item.value === draft.value.priority));

const assigneeOpen = ref(false);
const priorityOpen = ref(false);
const canSubmit = computed(() => draft.value.description.trim().length > 0 && !!draft.value.assignedTo && !!draft.value.priority);

// A required field waits dashed; once a send finds it empty it turns red, until it's chosen
const tried = ref(false);
const fieldUi = (filled: boolean) =>
  filled
    ? {}
    : tried.value
      ? { base: "bg-red-50/60 ring-red-300", placeholder: "text-red-600", leadingIcon: "text-red-500" }
      : { base: "shadow-none ring-0 outline-1 -outline-offset-1 outline-dashed outline-black/25" };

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
    priorityItems.map((item, i) => [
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
        <USelectMenu
          v-model="draft.assignedTo"
          v-model:open="assigneeOpen"
          class="min-w-0"
          value-key="value"
          :items="assigneeItems"
          :filter-fields="['label', 'description']"
          :placeholder="tried ? 'Sorumlu seçin' : 'Sorumlu'"
          icon="i-solar-user-circle-bold"
          :search-input="{ placeholder: 'İsim ya da departman' }"
          :content="{ align: 'start' }"
          :ui="{
            content: 'w-96',
            itemWrapper: 'flex-row items-center gap-3',
            itemLabel: 'max-w-3/4 shrink-0',
            itemDescription: 'ms-auto text-xs text-black/40',
            ...fieldUi(!!draft.assignedTo),
          }">
          <template #leading="{ ui }">
            <UiAvatar v-if="assigneeUser" :user="assigneeUser" :class="ui.leadingAvatar()" :size="ui.leadingAvatarSize()" />
          </template>
          <template #item-leading="{ item }">
            <UiAvatar :user="userMap.get(item.value)" size="2xs" />
          </template>
          <template #item-label="{ item }">
            {{ item.label }}
            <span v-if="item.isSelf" class="ms-1 rounded-md bg-black/6 px-1.5 py-px text-[11px] font-medium text-black/50">Ben</span>
          </template>
        </USelectMenu>

        <USelectMenu
          v-model="draft.priority"
          v-model:open="priorityOpen"
          class="shrink-0"
          icon="i-akar-icons-circle-alert-fill"
          value-key="value"
          :items="priorityItems"
          :search-input="false"
          :placeholder="tried ? 'Öncelik seçin' : 'Öncelik'"
          :content="{ align: 'start' }"
          :ui="fieldUi(!!draft.priority)">
          <template #leading>
            <UIcon v-if="priorityItem" data-slot="leadingIcon" :name="priorityItem.icon" :class="['size-4 shrink-0', priorityItem.ui.itemLeadingIcon]" />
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
