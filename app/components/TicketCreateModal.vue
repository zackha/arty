<!-- app/components/TicketCreateModal.vue -->
<script setup lang="ts">
import type { SelectItem } from "@nuxt/ui";
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{
  (e: "update:open", v: boolean): void;
  (e: "created"): void;
}>();

const supabase = useSupabaseClient();

const { data: orgUsers } = await useLazyFetch("/api/org/users", { default: () => [] });
const users = computed(() => orgUsers.value);

const form = reactive({
  description: "",
  priority: "medium",
  assignedTo: "",
});

const files = ref<File[]>([]);
const fileInputKey = ref(0);
const isSubmitting = ref(false);

const onFiles = (e: Event) => {
  const input = e.target as HTMLInputElement;
  files.value = Array.from(input.files ?? []);
};

const reset = () => {
  Object.assign(form, { description: "", priority: "medium", assignedTo: "" });
  files.value = [];
  fileInputKey.value += 1;
};

const priorityItems = [
  { label: "Düşük", value: "low", chip: { color: "neutral" } },
  { label: "Normal", value: "medium", chip: { color: "info" } },
  { label: "Yüksek", value: "high", chip: { color: "warning" } },
  { label: "Acil", value: "urgent", chip: { color: "error" } },
] satisfies SelectItem[];

const getPriorityChip = (v: string) => priorityItems.find((x) => x.value === v)?.chip;

watch(
  () => props.open,
  (v) => {
    if (!v && !isSubmitting.value) reset();
  },
);

type Uploaded = { path: string; name: string; size: number; mime?: string };

const MAX = 1024 * 1024;

const tooBig = (f: File) => f.size > MAX;
const hasTooBig = computed(() => files.value.some(tooBig));
const safeName = (s: string) => s.replace(/[^\w.\-() ]+/g, "_");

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

const canSubmit = computed(() => {
  return form.description.trim().length > 0 && form.assignedTo.trim().length > 0 && form.priority.trim().length > 0 && !hasTooBig.value;
});

const removeFile = (i: number) => {
  files.value.splice(i, 1);
  fileInputKey.value += 1;
};

const create = async () => {
  if (!canSubmit.value || isSubmitting.value) return;
  isSubmitting.value = true;

  try {
    const res = await $fetch<{ id: string }>("/api/tickets", {
      method: "POST",
      body: { description: form.description, priority: form.priority, assignedTo: form.assignedTo },
    });

    const uploaded = await uploadFiles(res.id, files.value);

    if (uploaded.length) {
      await $fetch(`/api/tickets/${res.id}/attachments`, { method: "POST", body: { attachments: uploaded } });
    }

    emit("created");
    emit("update:open", false);
    reset();
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <UModal :open="open" @update:open="emit('update:open', $event)">
    <template #content>
      <UTextarea v-model="form.description" autoresize variant="none" :rows="6" size="xs" placeholder="Açıklama yazın..." />

      <select v-model="form.assignedTo" class="outline-none border-none">
        <option value="" disabled>Takipçi seç</option>
        <option v-for="u in users" :key="u.auth_user_id" :value="u.auth_user_id">{{ u.first_name }} {{ u.last_name }} ({{ u.role }})</option>
      </select>

      <USelect v-model="form.priority" :items="priorityItems" value-key="value" size="xs">
        <template #leading="{ modelValue }">
          <UChip v-if="modelValue" v-bind="getPriorityChip(modelValue)" class="-mt-0.5" />
        </template>
      </USelect>

      <label class="underline cursor-pointer">
        <UIcon name="i-akar-icons-attach" class="inline-flex size-4" />
        <input :key="fileInputKey" type="file" multiple class="hidden" @change="onFiles" />
      </label>

      <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500 disabled:opacity-50" :disabled="!canSubmit || isSubmitting" @click="create">Gönder</button>

      <div class="flex flex-wrap gap-2">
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
    </template>
  </UModal>
</template>
