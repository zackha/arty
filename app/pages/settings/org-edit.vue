<script setup lang="ts">
const loading = ref(true);
const saving = ref(false);
const err = ref("");
const ok = ref(false);

const name = ref("");
const logoPath = ref("");

onMounted(async () => {
  try {
    const data: any = await $fetch("/api/org/overview");
    name.value = data.organization.name || "";
    logoPath.value = data.organization.logo_path || "";
  } catch (e: any) {
    err.value = e?.data?.statusMessage || e?.message || "Bir hata oluştu";
  } finally {
    loading.value = false;
  }
});

const save = async () => {
  saving.value = true;
  err.value = "";
  ok.value = false;
  try {
    await $fetch("/api/org/update", {
      method: "PATCH",
      body: { name: name.value, logoPath: logoPath.value || undefined },
    });
    ok.value = true;
  } catch (e: any) {
    err.value = e?.data?.statusMessage || e?.message || "Bir hata oluştu";
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <div class="min-h-screen p-6">
    <div class="max-w-2xl mx-auto border border-black/10 rounded-2xl p-6 flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-semibold">Organizasyon Düzenle</h1>
        <NuxtLink to="/app/org" class="text-sm underline opacity-80">Geri</NuxtLink>
      </div>

      <p v-if="loading" class="text-sm opacity-70">Yükleniyor...</p>
      <p v-else-if="err" class="text-sm text-red-600">{{ err }}</p>

      <template v-else>
        <input v-model="name" placeholder="Organizasyon adı" class="border border-black/15 rounded-xl px-3 py-2" />
        <input v-model="logoPath" placeholder="Logo path (opsiyonel)" class="border border-black/15 rounded-xl px-3 py-2" />

        <button class="border border-black rounded-xl px-3 py-2 font-medium disabled:opacity-50" :disabled="saving" @click="save">
          <span v-if="!saving">Kaydet</span>
          <span v-else>Kaydediliyor...</span>
        </button>

        <p v-if="ok" class="text-sm">Kaydedildi.</p>
      </template>
    </div>
  </div>
</template>
