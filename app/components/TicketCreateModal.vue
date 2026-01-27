<!-- app/components/TicketCreateModal.vue -->
<script setup lang="ts">
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{
  (e: "update:open", v: boolean): void;
  (e: "created"): void;
}>();

const supabase = useSupabaseClient();

const { data: orgData } = useLazyFetch("/api/org");
const users = computed(() => orgData.value?.users ?? []);

const form = reactive({
  description: "",
  priority: "",
  assignedTo: "",
});

type NewAttachment = { path: string; name: string; size: number; mime?: string };
const files = ref<File[]>([]);
const fileInputKey = ref(0);
const isSubmitting = ref(false);

const onFiles = (e: Event) => {
  const input = e.target as HTMLInputElement;
  files.value = Array.from(input.files ?? []);
};

const reset = () => {
  Object.assign(form, { description: "", priority: "", assignedTo: "" });
  files.value = [];
  fileInputKey.value += 1;
};

const canSubmit = computed(() => form.description.trim().length > 0);

watch(
  () => props.open,
  (v) => {
    if (!v) reset();
  },
);

const create = async () => {
  if (!canSubmit.value || isSubmitting.value) return;
  isSubmitting.value = true;

  try {
    // 1) önce ticket oluştur (attachments göndermiyoruz)
    const res = await $fetch<{ ok: boolean; id: string }>("/api/tickets", {
      method: "POST",
      body: {
        description: form.description,
        priority: form.priority || undefined,
        assignedTo: form.assignedTo,
        attachments: [], // ya da hiç gönderme
      },
    });

    // 2) dosyaları ticket id ile yükle
    const uploaded: NewAttachment[] = [];
    for (const f of files.value) {
      if (f.size > 1048576) throw new Error(`1MB üstü dosya: ${f.name}`);
      const safeName = f.name.replace(/[^\w.\-() ]+/g, "_");
      const path = `tickets/${res.id}/${crypto.randomUUID()}-${safeName}`;

      const { error } = await supabase.storage.from("ticket-attachments").upload(path, f, {
        upsert: false,
        contentType: f.type || undefined,
      });
      if (error) throw new Error(error.message);

      uploaded.push({ path, name: f.name, size: f.size, mime: f.type || undefined });
    }

    // 3) DB’ye bağla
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
  <UModal :open="open" @update:open="emit('update:open', $event)" title="Yeni talep" description="Talep detaylarını yaz, öncelik ve takipçi seç.">
    <template #body>
      <div class="space-y-3">
        <textarea v-model="form.description" placeholder="Açıklama yazın..." class="p-3 w-full min-h-28 resize-none bg-transparent outline-none border border-black/20" />

        <div class="flex gap-2">
          <select v-model="form.assignedTo" class="flex-1 bg-black/5 border border-black/20 px-2 py-1 outline-none">
            <option value="" disabled>Takipçi seç</option>
            <option v-for="u in users" :key="u.auth_user_id" :value="u.auth_user_id">{{ u.first_name }} {{ u.last_name }} ({{ u.role }})</option>
          </select>

          <select v-model="form.priority" class="w-36 bg-black/5 border border-black/20 px-2 py-1 outline-none">
            <option value="" disabled>Öncelik seç</option>
            <option value="low">Düşük</option>
            <option value="medium">Normal</option>
            <option value="high">Yüksek</option>
            <option value="urgent">Acil</option>
          </select>
        </div>

        <div class="flex items-center justify-between border-t border-dotted border-black/30 pt-3">
          <label class="underline cursor-pointer">
            attach
            <input :key="fileInputKey" type="file" multiple class="hidden" @change="onFiles" />
          </label>

          <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500 disabled:opacity-50" :disabled="!canSubmit || isSubmitting" @click="create">Gönder</button>
        </div>

        <div v-if="files.length" class="text-black/60">
          <div v-for="f in files" :key="f.name">{{ f.name }} ({{ Math.ceil(f.size / 1024) }} KB)</div>
        </div>
      </div>
    </template>

    <template #footer>
      <div class="flex justify-between w-full">
        <button class="px-2 py-1 hover:underline cursor-pointer" @click="emit('update:open', false)">Vazgeç</button>
      </div>
    </template>
  </UModal>
</template>
