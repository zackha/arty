<script setup lang="ts">
import type { SelectMenuItem } from "@nuxt/ui";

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
  priority: "medium" as TicketPriority,
  assignedTo: "",
});

const files = ref<File[]>([]);
const isSubmitting = ref(false);
const priorityItems = [
  { label: "Düşük", value: "low" },
  { label: "Normal", value: "medium" },
  { label: "Yüksek", value: "high" },
  { label: "Acil", value: "urgent" },
];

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
const assigneeAvatar = computed(() => assigneeItems.value.find((item) => item.value === form.assignedTo)?.avatar);

const hasOversizedFiles = computed(() => files.value.some((file) => file.size > ticketAttachmentMaxSize));

const onFiles = (event: Event) => {
  const input = event.target as HTMLInputElement;
  files.value = addAttachments(files.value, Array.from(input.files ?? []));
  input.value = "";
};

const reset = () => {
  Object.assign(form, { description: "", priority: "medium", assignedTo: "" });
  files.value = [];
};
const canSubmit = computed(() => form.description.trim().length > 0 && form.assignedTo.trim().length > 0 && form.priority.trim().length > 0 && !hasOversizedFiles.value);

const create = async () => {
  if (!canSubmit.value || isSubmitting.value) return;

  isSubmitting.value = true;

  const payload = {
    description: form.description,
    priority: form.priority,
    assignedTo: form.assignedTo,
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
          <UTextarea v-model="form.description" autoresize variant="none" :rows="6" :maxrows="18" placeholder="Açıklama yazın..." />
        </div>

        <div class="flex items-center justify-between p-3">
          <div class="flex items-center gap-3">
            <label class="flex size-7 cursor-pointer items-center justify-center rounded text-black/50 transition hover:bg-black/5 hover:text-black">
              <UIcon name="i-akar-icons-attach" class="inline-flex size-4" />
              <input type="file" multiple class="hidden" @change="onFiles" />
            </label>

            <USelectMenu
              v-model="form.assignedTo"
              value-key="value"
              size="sm"
              :items="assigneeItems"
              :avatar="assigneeAvatar"
              :ui="{ base: 'rounded-full shadow-sm', trailing: 'p-0 hidden', content: 'rounded-xl w-44' }"
              :content="{
                align: 'start',
              }"
              :search-input="{
                placeholder: 'Kullanıcı ara...',
              }"
              icon="i-solar-user-circle-linear"
              placeholder="Takipçi seç"
              class="w-32" />

            <select v-model="form.priority" class="h-8 rounded border border-black/10 bg-transparent px-2 text-sm text-black transition outline-none focus:border-black/30">
              <option v-for="item in priorityItems" :key="item.value" :value="item.value">
                {{ item.label }}
              </option>
            </select>
          </div>

          <UButton loading-auto :disabled="!canSubmit || isSubmitting" @click="create" class="cursor-pointer font-bold transition">
            {{ isSubmitting ? "Talep oluşturuluyor" : "Talep oluştur" }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
