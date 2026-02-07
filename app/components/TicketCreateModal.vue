<!-- app/components/TicketCreateModal.vue -->
<script setup lang="ts">
import type { SelectItem } from "@nuxt/ui";
import { toast } from "vue-sonner";
import HeadlessToast from "./HeadlessToast.vue";
import HeadlessLoadingToast from "./HeadlessLoadingToast.vue";

// --- Props & Emits ---
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{
  (e: "update:open", v: boolean): void;
}>();

// --- State ---
const supabase = useSupabaseClient();
const { tickets } = useTickets();
const { data: orgUsers } = await useLazyFetch("/api/org/users", { default: () => [] });
const { data: meData } = await useLazyFetch("/api/me", { default: () => null });
const me = computed(() => meData.value);
const users = computed(() => orgUsers.value.filter((u: any) => u.auth_user_id !== me.value?.auth_user_id));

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

const avatarUrl = (p?: string | null) => {
  if (!p) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(p).data.publicUrl;
};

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
const safeName = (s: string) => s.replace(/[^\w.\-() ]+/g, "_");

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

// --- Upload Logic ---
type Uploaded = { path: string; name: string; size: number; mime?: string };

const uploadFiles = async (ticketId: string, list: File[]): Promise<Uploaded[]> => {
  if (!list.length) return [];
  for (const f of list) if (f.size > MAX) throw new Error(`1MB üstü dosya: ${f.name}`);

  const bucket = supabase.storage.from("ticket-attachments");
  return Promise.all(
    list.map(async (f) => {
      const path = `tickets/${ticketId}/${crypto.randomUUID()}-${safeName(f.name)}`;
      const { error } = await bucket.upload(path, f, { upsert: false, contentType: f.type || undefined });
      if (error) throw new Error(error.message);
      return { path, name: f.name, size: f.size, mime: f.type || undefined } satisfies Uploaded;
    }),
  );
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

  emit("update:open", false);

  const tid = toast.custom(markRaw(HeadlessLoadingToast), { duration: Infinity });

  try {
    const res = await $fetch<{ ok: true; id: string; title: string }>("/api/tickets", {
      method: "POST",
      body: payload,
    });

    const uploaded = await uploadFiles(res.id, list);

    if (uploaded.length) {
      await $fetch(`/api/tickets/${res.id}/attachments`, {
        method: "POST",
        body: { attachments: uploaded },
      });
    }

    tickets.value = [
      {
        id: res.id,
        title: res.title,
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
        attachment_count: uploaded.length,
      },
      ...tickets.value.filter((t) => t.id !== tempId && t.id !== res.id),
    ];

    toast.dismiss(tid);

    toast.custom(markRaw(HeadlessToast), {
      duration: 8000,
      componentProps: { title: res.title, id: res.id },
    });
    reset();
  } catch (e: any) {
    tickets.value = tickets.value.filter((t) => t.id !== tempId);
    toast.dismiss(tid);
    toast.error("Talep oluşturulamadı", {
      description: e?.message || "Bir hata oluştu",
      duration: 8000,
    });
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <UModal :open="open" @update:open="emit('update:open', $event)" :ui="{ content: 'rounded-xl ring-0', overlay: 'backdrop-blur-sm bg-elevated/10' }">
    <template #content>
      <div>
        <div class="p-3 w-full flex gap-3 pb-0 flex-col">
          <div v-if="files.length" class="flex flex-wrap gap-2 text-black/60">
            <div
              v-for="(f, i) in files"
              :key="`${f.name}-${f.size}-${i}`"
              class="flex gap-2 border py-1 pl-2 px-1.5 rounded-full border-black/15 items-center hover:bg-black/5 transition"
            >
              <span class="inline-flex items-center gap-1">
                <UIcon name="i-akar-icons-file" class="size-2.5" />
                <span class="mt-px text-[11px] truncate max-w-60">
                  {{ f.name }}
                </span>
                <span v-if="f.size > 1048576" class="text-[11px] truncate text-red-600">(1MB üstü)</span>
              </span>

              <button
                type="button"
                class="bg-black/10 cursor-pointer hover:bg-black/15 transition rounded-full size-3.5 flex items-center justify-center"
                aria-label="Dosyayı kaldır"
                @click.stop.prevent="removeFile(i)"
              >
                <UIcon class="size-2.5 text-black/40" name="i-akar-icons-x-small" />
              </button>
            </div>
          </div>
          <UTextarea v-model="form.description" autoresize variant="none" :rows="6" :maxrows="18" size="xs" placeholder="Açıklama yazın..." />
        </div>

        <div class="flex items-center justify-between p-3">
          <div class="flex items-center gap-3">
            <label class="cursor-pointer size-6 flex items-center justify-center text-black/50 hover:bg-black/5 hover:text-black rounded transition">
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

          <UButton loading-auto :disabled="!canSubmit || isSubmitting" @click="create" class="font-bold text-xs cursor-pointer transition">
            <span class="mt-0.5">{{ isSubmitting ? "Talep oluşturuluyor" : "Talep oluştur" }}</span>
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
