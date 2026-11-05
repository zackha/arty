<script setup lang="ts">
// The new ticket form, in the "Yeni Talep" modal (TicketsCreate) and the desktop app's quick ticket window
// (pages/quick-ticket.vue). It fills useTickets' draft; sending it is the parent's, on submit. Cmd/Ctrl+Enter sends it,
// or opens what is still to be chosen, before the editor would take it as a line break. A pasted screenshot is attached.
// ready: the editor, loaded on its own, can be typed into.
import type { SelectMenuItem } from "@nuxt/ui";

const emit = defineEmits<{ (e: "submit"): void; (e: "ready"): void }>();
const { newDraft: draft } = useTickets();
const { me, activeUsers: users } = useWorkspace();
const dropzone = useTemplateRef<{ onFiles: (e: Event) => void; onPaste: (e: ClipboardEvent) => void }>("dropzone");
const editor = useTemplateRef<{ focus: () => void }>("editor");

const priorityItems = Object.entries(PRIORITY_META).map(([value, meta]) => ({
  label: meta.label,
  value,
  icon: meta.icon,
  ui: { itemLeadingIcon: meta.menuIconClass },
})) satisfies SelectMenuItem[];

const assigneeItems = computed(() =>
  users.value.map((u: any) => {
    const isSelf = u.auth_user_id === me.value?.auth_user_id;
    return { label: isSelf ? `${u.first_name} ${u.last_name}`.trim() + " (Ben)" : `${u.first_name} ${u.last_name}`.trim(), value: u.auth_user_id } satisfies SelectMenuItem;
  }),
);

const assigneeUser = computed(() => users.value.find((u: any) => u.auth_user_id === draft.value.assignedTo));

const assigneeOpen = ref(false);
const priorityOpen = ref(false);
const canSubmit = computed(() => draft.value.description.trim().length > 0 && !!draft.value.assignedTo && !!draft.value.priority);

const submit = () => {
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

defineExpose({ focus: () => editor.value?.focus() });
</script>

<template>
  <div class="relative flex max-h-screen flex-col overflow-hidden" @keydown.capture="onKeydown" @paste.capture="dropzone?.onPaste">
    <div class="min-h-0 flex-1 overflow-y-auto">
      <div class="flex w-full flex-col">
        <UiAttachmentDraft v-model="draft.files" />
        <LazyUiEditor
          ref="editor"
          v-model="draft.description"
          autofocus
          :users="users"
          placeholder="Açıklama yazın..."
          :ui="{ base: 'min-h-36 pt-3 p-4 sm:p-4 sm:pt-3' }"
          @mount="emit('ready')" />
      </div>
    </div>

    <div class="flex shrink-0 items-center justify-between border-t border-black/5 bg-black/1 p-3">
      <div class="flex items-center gap-3">
        <label class="ring-accented hover:bg-elevated flex size-8 cursor-pointer items-center justify-center rounded-full text-black/60 shadow-sm ring ring-inset">
          <UiSystemIcon name="paperclip" weight="medium" class="size-4" />
          <input type="file" multiple class="hidden" @change="dropzone?.onFiles" />
        </label>

        <USelectMenu
          v-model="draft.assignedTo"
          v-model:open="assigneeOpen"
          value-key="value"
          :items="assigneeItems"
          placeholder="Sorumlu"
          icon="i-solar-user-circle-bold"
          :search-input="{ placeholder: 'Kullanıcı ara...' }"
          :content="{ align: 'start' }">
          <template #leading="{ ui }">
            <UiAvatar
              v-if="assigneeUser"
              :path="assigneeUser.avatar_path"
              :name="`${assigneeUser.first_name} ${assigneeUser.last_name}`.trim()"
              :class="ui.leadingAvatar()"
              :size="ui.leadingAvatarSize()" />
          </template>
          <template #item-leading="{ item }">
            <UiAvatar :path="(users ?? []).find((u: any) => u.auth_user_id === item.value)?.avatar_path" :name="item.label" size="2xs" />
          </template>
        </USelectMenu>

        <USelectMenu
          v-model="draft.priority"
          v-model:open="priorityOpen"
          icon="i-akar-icons-circle-alert-fill"
          value-key="value"
          :items="priorityItems"
          :search-input="false"
          placeholder="Öncelik"
          :content="{ align: 'start' }">
          <template #leading>
            <UIcon
              v-if="draft.priority"
              data-slot="leadingIcon"
              :name="priorityItems.find((item) => item.value === draft.priority)?.icon"
              :class="['size-4 shrink-0', priorityItems.find((item) => item.value === draft.priority)?.ui?.itemLeadingIcon]" />
          </template>
        </USelectMenu>
      </div>

      <div class="flex items-center gap-2">
        <UiAiTextEditor v-model="draft.description" />
        <button :disabled="!canSubmit" @click="submit" :class="['button px-3.5', canSubmit ? 'bg-blue-500' : 'bg-blue-300']">Talep oluştur</button>
      </div>
    </div>

    <UiAttachmentDropzone ref="dropzone" v-model="draft.files" fixed />
  </div>
</template>
