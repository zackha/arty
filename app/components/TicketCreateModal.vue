<!-- app/components/TicketCreateModal.vue -->
<script setup lang="ts">
import type { SelectItem } from "@nuxt/ui";

// --- Props & Emits ---
const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{
  (e: "update:modelValue", v: boolean): void;
}>();

// --- State ---
const { avatarUrl } = useAvatar();
const { tickets, createTicket, uploadTicketAttachments } = useTickets();
const { me, users: workspaceUsers } = useWorkspace();
const users = computed(() => workspaceUsers.value.filter((u: any) => u.auth_user_id !== me.value?.auth_user_id));

const form = reactive({
  description: "",
  priority: "medium",
  assignedTo: "",
});

const files = ref<File[]>([]);
const fileInputKey = ref(0);
const isSubmitting = ref(false);

// --- Priority & Assignee Items ---
const priorityItems = [
  { label: "Düşük", value: "low", chip: { color: "neutral" } },
  { label: "Normal", value: "medium", chip: { color: "info" } },
  { label: "Yüksek", value: "high", chip: { color: "warning" } },
  { label: "Acil", value: "urgent", chip: { color: "error" } },
] satisfies SelectItem[];

const getPriorityChip = (v: string) => priorityItems.find((x) => x.value === v)?.chip;

const assigneeItems = computed(() =>
  (users.value ?? []).map(
    (u: any) =>
      ({
        label: `${u.first_name} ${u.last_name}`.trim(),
        value: u.auth_user_id,
        avatar: {
          src: avatarUrl(u.avatar_path),
          alt: `${u.first_name} ${u.last_name}`.trim(),
        },
      }) satisfies SelectItem,
  ),
);

const assigneeAvatar = computed(() => assigneeItems.value.find((x: any) => x.value === form.assignedTo)?.avatar);

// --- File Handling ---
const MAX = 1024 * 1024;
const tooBig = (f: File) => f.size > MAX;
const hasTooBig = computed(() => files.value.some(tooBig));

const onFiles = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const picked = Array.from(input.files ?? []);
  if (!picked.length) return;

  const seen = new Set(files.value.map((f) => `${f.name}-${f.size}-${f.lastModified}`));
  for (const f of picked) {
    const k = `${f.name}-${f.size}-${f.lastModified}`;
    if (!seen.has(k)) files.value.push(f);
  }
  fileInputKey.value += 1;
};

const removeFile = (i: number) => {
  files.value.splice(i, 1);
  fileInputKey.value += 1;
};

const reset = () => {
  Object.assign(form, { description: "", priority: "medium", assignedTo: "" });
  files.value = [];
  fileInputKey.value += 1;
};

// --- Submission Logic ---
const canSubmit = computed(() => {
  return form.description.trim().length > 0 && form.assignedTo.trim().length > 0 && form.priority.trim().length > 0 && !hasTooBig.value;
});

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

  tickets.value = [
    {
      id: tempId,
      __creating: true,
      title: "Talep oluşturuluyor...",
      description: payload.description,
      priority: payload.priority,
      status: "open",
      created_at: now,
      updated_at: now,
      created_by: me.value?.auth_user_id ?? me.value?.id ?? null,
      assigned_to: payload.assignedTo,
      created_by_user: me.value ?? null,
      assigned_to_user: assigned,
      comment_count: 0,
      attachment_count: list.length,
    },
    ...tickets.value.filter((t) => t.id !== tempId),
  ];

  emit("update:modelValue", false);

  await createTicket(payload)
    .then(async (created) => {
      tickets.value = [
        {
          id: created.id,
          title: created.title,
          number: created.number,
          description: payload.description,
          priority: payload.priority,
          status: "open",
          created_at: now,
          updated_at: new Date().toISOString(),
          created_by: me.value?.auth_user_id ?? me.value?.id ?? null,
          assigned_to: payload.assignedTo,
          created_by_user: me.value ?? null,
          assigned_to_user: assigned,
          comment_count: 0,
          attachment_count: list.length,
        },
        ...tickets.value.filter((t) => t.id !== tempId && t.id !== created.id),
      ];

      const uploaded = await uploadTicketAttachments(created.id, list);
      tickets.value = tickets.value.map((t) => (t.id === created.id ? { ...t, attachment_count: uploaded.length } : t));
      reset();
    })
    .catch(() => {
      if (tickets.value.some((t) => t.id === tempId)) {
        tickets.value = tickets.value.filter((t) => t.id !== tempId);
      }
    })
    .finally(() => {
      isSubmitting.value = false;
    });
};
</script>

<template>
  <UModal
    :open="modelValue"
    title="Yeni Talep Oluştur"
    description="Yeni bir destek talebi oluşturun"
    @update:open="emit('update:modelValue', $event)"
    :ui="{ content: 'rounded-xl ring-0', overlay: 'backdrop-blur-sm bg-elevated/10' }">
    <template #content>
      <div>
        <div class="flex w-full flex-col gap-3 p-3 pb-0">
          <div v-if="files.length" class="flex flex-wrap gap-2 text-black/60">
            <div
              v-for="(f, i) in files"
              :key="`${f.name}-${f.size}-${i}`"
              class="flex items-center gap-2 rounded-full border border-black/15 px-1.5 py-1 pl-2 transition hover:bg-black/5">
              <span class="inline-flex items-center gap-1">
                <UIcon name="i-akar-icons-file" class="size-2.5" />
                <span class="mt-px max-w-60 truncate text-[11px]">
                  {{ f.name }}
                </span>
                <span v-if="f.size > 1048576" class="truncate text-[11px] text-red-600">(1MB üstü)</span>
              </span>

              <button
                type="button"
                class="flex size-3.5 cursor-pointer items-center justify-center rounded-full bg-black/10 transition hover:bg-black/15"
                aria-label="Dosyayı kaldır"
                @click.stop.prevent="removeFile(i)">
                <UIcon class="size-2.5 text-black/40" name="i-akar-icons-x-small" />
              </button>
            </div>
          </div>
          <UTextarea v-model="form.description" autoresize variant="none" :rows="6" :maxrows="18" size="xs" placeholder="Açıklama yazın..." />
        </div>

        <div class="flex items-center justify-between p-3">
          <div class="flex items-center gap-3">
            <label class="flex size-6 cursor-pointer items-center justify-center rounded text-black/50 transition hover:bg-black/5 hover:text-black">
              <UIcon name="i-akar-icons-attach" class="inline-flex size-3.5" />
              <input :key="fileInputKey" type="file" multiple class="hidden" @change="onFiles" />
            </label>

            <USelect v-model="form.assignedTo" :items="assigneeItems" value-key="value" size="xs" :avatar="assigneeAvatar" placeholder="Takipçi seç" />

            <USelect v-model="form.priority" :items="priorityItems" value-key="value" size="xs">
              <template #leading="{ modelValue }">
                <UChip v-if="modelValue" v-bind="getPriorityChip(modelValue)" class="-mt-0.5" />
              </template>
            </USelect>
          </div>

          <UButton loading-auto :disabled="!canSubmit || isSubmitting" @click="create" class="cursor-pointer text-xs font-bold transition">
            <span class="mt-0.5">{{ isSubmitting ? "Talep oluşturuluyor" : "Talep oluştur" }}</span>
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
