<!-- app/pages/index.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();
const user = useSupabaseUser();

useSeoMeta({ title: "Raysdesk..." });

const { data, refresh } = useLazyFetch("/api/tickets");
const tickets = computed(() => data.value?.tickets ?? []);

const { data: orgData } = useLazyFetch("/api/org");
const users = computed(() => orgData.value?.users ?? []);
const orgId = computed(() => orgData.value?.organization?.id ?? "");

const form = reactive({ description: "", priority: "", assignedTo: "" });
const reset = () => Object.assign(form, { description: "", priority: "", assignedTo: "" });

/** ✅ Seçilen dosyalar (upload edilmedi) */
const files = ref<File[]>([]);

const MAX_BYTES = 1 * 1024 * 1024; // 1MB

const addFiles = (list: FileList | null) => {
  if (!list) return;

  const next: File[] = [];
  for (const f of Array.from(list)) {
    if (f.size > MAX_BYTES) {
      alert(`${f.name} çok büyük (max 1MB)`);
      continue;
    }
    next.push(f);
  }

  // append
  files.value = [...files.value, ...next];
};

const removeFile = (i: number) => {
  files.value = files.value.filter((_, idx) => idx !== i);
};

const clearFiles = () => {
  files.value = [];
};

const safeName = (name: string) => name.replace(/[^\w.\-]+/g, "_");

const uploadTicketFiles = async (ticketId: string) => {
  if (!orgId.value) throw new Error("Missing org id");

  const uploaded: { path: string; file: File }[] = [];
  const metas: { path: string; fileName?: string; contentType?: string; sizeBytes?: number }[] = [];

  for (const f of files.value) {
    const key = globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random().toString(16).slice(2);
    const path = `orgs/${orgId.value}/tickets/${ticketId}/${key}_${safeName(f.name)}`;

    const { error } = await supabase.storage.from("ticket-files").upload(path, f, {
      upsert: false,
      contentType: f.type || "application/octet-stream",
    });

    if (error) {
      // cleanup already uploaded
      if (uploaded.length) {
        await supabase.storage.from("ticket-files").remove(uploaded.map((x) => x.path));
      }
      throw error;
    }

    uploaded.push({ path, file: f });
    metas.push({
      path,
      fileName: f.name,
      contentType: f.type || "application/octet-stream",
      sizeBytes: f.size,
    });
  }

  // DB’ye kaydet
  if (metas.length) {
    await $fetch(`/api/tickets/${ticketId}/attachments`, {
      method: "POST",
      body: { files: metas },
    });
  }
};

const create = async () => {
  // ticket oluştur
  const res = await $fetch<{ ok: boolean; id: string }>("/api/tickets", {
    method: "POST",
    body: { ...form, attachmentPath: "" }, // eski alan kalsın diye boş geçiyoruz
  });

  // dosyaları sonradan upload et + DB'ye yaz
  if (res?.id && files.value.length) {
    await uploadTicketFiles(res.id);
  }

  await refresh();
  reset();
  clearFiles();
};
</script>

<template>
  <section v-if="!user" class="flex flex-col items-center">
    <p class="mb-3 text-black/50">basit ve sade bir talep yönetim sistemi.</p>
    <div class="flex items-center gap-2">
      <NuxtLink to="/login" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Giriş Yap </NuxtLink>
      <NuxtLink to="/register" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Kayıt Ol </NuxtLink>
    </div>
  </section>

  <section v-else class="flex flex-col p-3 mx-auto space-y-8 w-96">
    <div class="border rounded border-dotted border-black/30">
      <textarea v-model="form.description" placeholder="Açıklama yazın..." class="p-3 w-full resize-none bg-transparent outline-none" />

      <div class="flex flex-col">
        <div class="gap-2 flex justify-end p-3">
          <select v-model="form.assignedTo" class="bg-black/10 outline-none">
            <option value="" disabled>Takipçi seç</option>
            <option v-for="u in users" :key="u.auth_user_id" :value="u.auth_user_id">{{ u.first_name }} {{ u.last_name }} ({{ u.role }})</option>
          </select>

          <select v-model="form.priority" class="bg-black/10 outline-none">
            <option value="" disabled>Öncelik seç</option>
            <option value="low">Düşük</option>
            <option value="medium">Normal</option>
            <option value="high">Yüksek</option>
            <option value="urgent">Acil</option>
          </select>
        </div>
        <div class="flex justify-between border-t border-dotted border-black/30 p-3 items-center">
          <div class="flex items-center gap-3">
            <label class="underline cursor-pointer">
              attach
              <input
                type="file"
                multiple
                class="hidden"
                @change="
                  (e) => {
                    addFiles((e.target as HTMLInputElement).files);
                    (e.target as HTMLInputElement).value = '';
                  }
                "
              />
            </label>

            <span v-if="files.length" class="text-xs text-black/50">{{ files.length }} dosya</span>
          </div>

          <button @click="create" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500 ml-8">Gönder</button>
        </div>

        <!-- seçilen dosya listesi -->
        <div v-if="files.length" class="border-t border-dotted border-black/30 p-3 space-y-1">
          <div v-for="(f, i) in files" :key="f.name + i" class="flex items-center justify-between text-xs">
            <span class="truncate"
              >{{ f.name }} <span class="text-black/40">({{ Math.ceil(f.size / 1024) }}KB)</span></span
            >
            <button class="underline" @click="removeFile(i)">Sil</button>
          </div>
        </div>
      </div>
    </div>

    <Transition name="page" mode="out-in">
      <div v-if="!data">Yükleniyor...</div>
      <div v-else-if="!tickets.length" class="flex flex-col items-center justify-center space-y-3 text-black/50 h-40">
        <UIcon name="i-dinkie-icons-pencil" class="size-6" /><span>Henüz talep yok</span>
      </div>
      <div v-else class="space-y-2">
        <div class="font-semibold ml-3">Talepler</div>
        <div class="flex flex-col space-y-3">
          <NuxtLink :to="`/ticket/${t.id}`" v-for="t in tickets" :key="t.id" class="border hover:bg-black/5 p-3 border-dotted border-black/30 rounded flex space-x-3">
            <div>{{ t.status === "closed" ? "🟣" : "🟢" }}</div>
            <div class="flex flex-col space-y-1">
              <div class="flex space-x-2 items-center flex-wrap">
                <span class="">{{ t.title }}</span>
              </div>
              <div class="text-black/50 flex space-x-1">
                <span>{{ t.created_by_user.first_name }} {{ t.created_by_user.last_name }} -</span>
                <NuxtTime locale="tr-TR" :datetime="t.created_at" relative />
              </div>
            </div>
          </NuxtLink>
        </div>
      </div>
    </Transition>
  </section>
</template>
