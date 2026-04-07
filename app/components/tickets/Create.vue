<script setup lang="ts">
import type { AvatarProps, EditorToolbarItem, SelectMenuItem } from "@nuxt/ui";

defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{
  (e: "update:modelValue", v: boolean): void;
}>();
const supabase = useSupabaseClient();
const { tickets, createTicket, uploadTicketAttachments, addAttachments, removeAttachment } = useTickets();
const { me, users: workspaceUsers } = useWorkspace();
const { ticketAttachmentMaxSize } = useFileStorage();
const users = computed(() => workspaceUsers.value.filter((u: any) => u.auth_user_id !== me.value?.auth_user_id));

const form = reactive({
  description: "",
  priority: "" as TicketPriority | "",
  assignedTo: "",
});

const files = ref<File[]>([]);
const isSubmitting = ref(false);
const editorToolbarItems: EditorToolbarItem[][] = [
  [
    { kind: "mark", mark: "bold", icon: "i-solar-text-bold-bold" },
    { kind: "mark", mark: "italic", icon: "i-solar-text-italic-bold" },
    { kind: "link", icon: "i-solar-link-round-bold" },
    { kind: "bulletList", icon: "i-solar-checklist-bold" },
  ],
];
const priorityItems = [
  { label: "Düşük", value: "low", icon: "i-akar-icons-circle-fill", ui: { itemLeadingIcon: "text-zinc-400 group-data-highlighted:not-group-data-disabled:text-zinc-600" } },
  { label: "Normal", value: "medium", icon: "i-akar-icons-circle-fill", ui: { itemLeadingIcon: "text-sky-500 group-data-highlighted:not-group-data-disabled:text-sky-600" } },
  { label: "Yüksek", value: "high", icon: "i-akar-icons-circle-fill", ui: { itemLeadingIcon: "text-amber-500 group-data-highlighted:not-group-data-disabled:text-amber-600" } },
  { label: "Acil", value: "urgent", icon: "i-akar-icons-circle-alert-fill", ui: { itemLeadingIcon: "text-red-500 group-data-highlighted:not-group-data-disabled:text-red-600" } },
] satisfies SelectMenuItem[];

const assigneeItems = computed(() =>
  (users.value ?? []).map(
    (u: any) =>
      ({
        label: `${u.first_name} ${u.last_name}`.trim(),
        value: u.auth_user_id,
        avatar: {
          src: u.avatar_path ? supabase.storage.from("user-avatars").getPublicUrl(u.avatar_path).data.publicUrl : "",
          alt: `${u.first_name} ${u.last_name}`.trim(),
          loading: "lazy" as const,
        },
      }) satisfies SelectMenuItem,
  ),
);

const hasOversizedFiles = computed(() => files.value.some((file) => file.size > ticketAttachmentMaxSize));

const onFiles = (event: Event) => {
  const input = event.target as HTMLInputElement;
  files.value = addAttachments(files.value, Array.from(input.files ?? []));
  input.value = "";
};

const reset = () => {
  Object.assign(form, { description: "", priority: "", assignedTo: "" });
  files.value = [];
};
const canSubmit = computed(() => form.description.trim().length > 0 && form.assignedTo.trim().length > 0 && !!form.priority && !hasOversizedFiles.value);

const create = async () => {
  if (!canSubmit.value || isSubmitting.value) return;

  isSubmitting.value = true;

  const payload: NewTicketPayload = {
    description: form.description.trim(),
    priority: form.priority as TicketPriority,
    assignedTo: form.assignedTo.trim(),
  };

  const list = [...files.value];
  const tempId = `creating-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const assigned = users.value.find((u: any) => u.auth_user_id === payload.assignedTo) ?? null;
  const ticketBase = {
    description: payload.description,
    priority: payload.priority,
    status: "open",
    created_at: now,
    created_by: me.value?.auth_user_id ?? me.value?.id ?? null,
    assigned_to: payload.assignedTo,
    created_by_user: me.value ?? null,
    assigned_to_user: assigned,
    comment_count: 0,
    attachment_count: list.length,
  };

  tickets.value = [
    {
      ...ticketBase,
      id: tempId,
      __creating: true,
      title: "Talep oluşturuluyor...",
      updated_at: now,
    },
    ...tickets.value.filter((t) => t.id !== tempId),
  ];

  emit("update:modelValue", false);

  try {
    const created = await createTicket(payload);

    tickets.value = [
      {
        ...ticketBase,
        id: created.id,
        title: created.title,
        number: created.number,
        updated_at: new Date().toISOString(),
      },
      ...tickets.value.filter((t) => t.id !== tempId && t.id !== created.id),
    ];

    const uploaded = await uploadTicketAttachments(created.id, list);
    tickets.value = tickets.value.map((t) => (t.id === created.id ? { ...t, attachment_count: uploaded.length } : t));
    reset();
  } catch {
    tickets.value = tickets.value.filter((t) => t.id !== tempId);
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <UModal :open="modelValue" title="Yeni Talep Oluştur" description="Yeni bir destek talebi oluşturun" @update:open="emit('update:modelValue', $event)">
    <template #content>
      <div>
        <div class="flex w-full flex-col gap-3 p-3 pb-0">
          <UiAttachmentList :items="files" muted @remove="files = removeAttachment(files, $event.index)" />
          <UEditor
            v-slot="{ editor }"
            v-model="form.description"
            content-type="markdown"
            placeholder="Açıklama yazın..."
            :ui="{ content: 'min-h-36', base: 'min-h-36 px-1 sm:px-1' }">
            <UEditorToolbar :editor="editor" :items="editorToolbarItems" layout="bubble" />
          </UEditor>
        </div>

        <div class="flex items-center justify-between p-3">
          <div class="flex items-center gap-3">
            <label class="ring-accented hover:bg-elevated flex size-8 cursor-pointer items-center justify-center rounded-full text-black/60 shadow-sm ring transition ring-inset">
              <UIcon name="i-solar-paperclip-bold" class="inline-flex size-3.5" />
              <input type="file" multiple class="hidden" @change="onFiles" />
            </label>

            <USelectMenu
              v-model="form.assignedTo"
              value-key="value"
              :items="assigneeItems"
              placeholder="Sorumlu"
              icon="i-solar-user-circle-bold"
              :search-input="{ placeholder: 'Kullanıcı ara...' }"
              :content="{ align: 'start' }">
              <template #leading="{ ui }">
                <UAvatar
                  v-if="form.assignedTo"
                  v-bind="assigneeItems.find((item) => item.value === form.assignedTo)?.avatar"
                  :class="ui.leadingAvatar()"
                  :size="ui.leadingAvatarSize() as AvatarProps['size']" />
              </template>
            </USelectMenu>

            <USelectMenu
              v-model="form.priority"
              icon="i-solar-danger-circle-bold"
              value-key="value"
              :items="priorityItems"
              :search-input="false"
              placeholder="Öncelik"
              :content="{ align: 'start' }">
              <template #leading>
                <UIcon
                  v-if="form.priority"
                  data-slot="leadingIcon"
                  :name="priorityItems.find((item) => item.value === form.priority)?.icon"
                  :class="['size-4 shrink-0', priorityItems.find((item) => item.value === form.priority)?.ui?.itemLeadingIcon]" />
              </template>
            </USelectMenu>
          </div>

          <div loading-auto :disabled="!canSubmit || isSubmitting" @click="create" class="button bg-blue-500 px-3">
            {{ isSubmitting ? "Talep oluşturuluyor" : "Talep oluştur" }}
          </div>
        </div>
      </div>
    </template>
  </UModal>
</template>
