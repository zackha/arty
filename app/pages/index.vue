<script setup lang="ts">
const user = useSupabaseUser();
const supabase = useSupabaseClient();

useSeoMeta({ title: "Raysdesk..." });

const { data, refresh } = useLazyFetch("/api/tickets");
const tickets = computed(() => data.value?.tickets ?? []);

const { data: orgData } = useLazyFetch("/api/org");
const users = computed(() => orgData.value?.users ?? []);

const form = reactive({
  description: "",
  priority: "",
  assignedTo: "",
});

type NewAttachment = { path: string; name: string; size: number; mime?: string };
const files = ref<File[]>([]);

const onFiles = (e: Event) => {
  const input = e.target as HTMLInputElement;
  files.value = Array.from(input.files ?? []);
};

const reset = () => {
  Object.assign(form, { description: "", priority: "", assignedTo: "" });
  files.value = [];
};

const create = async () => {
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

  await refresh();
  reset();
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
          <label class="underline cursor-pointer">
            attach
            <input type="file" multiple class="hidden" @change="onFiles" />
          </label>

          <button @click="create" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500 ml-8">Gönder</button>
        </div>

        <div v-if="files.length" class="px-3 pb-3 text-black/60">
          <div v-for="f in files" :key="f.name">{{ f.name }} ({{ Math.ceil(f.size / 1024) }} KB)</div>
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
                <span>{{ t.title }}</span>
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
