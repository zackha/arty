<script setup lang="ts">
const form = reactive({
  firstName: "",
  lastName: "",
  companyName: "",
  email: "",
});

const sent = ref(false);
const err = ref("");
const loading = ref(false);

const submit = async () => {
  err.value = "";
  loading.value = true;
  try {
    await $fetch("/api/auth/register", { method: "POST", body: form });
    sent.value = true;
  } catch (e: any) {
    err.value = e?.data?.statusMessage || e?.message || "Bir hata oluştu";
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-6">
    <div class="w-full max-w-md border border-black/10 rounded-2xl p-6 flex flex-col gap-4">
      <div>
        <h1 class="text-xl font-semibold">Kayıt</h1>
        <p class="text-sm opacity-70">Bilgileri doldur, link emailine gelsin.</p>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <input v-model="form.firstName" placeholder="Ad" class="border border-black/15 rounded-xl px-3 py-2" />
        <input v-model="form.lastName" placeholder="Soyad" class="border border-black/15 rounded-xl px-3 py-2" />
      </div>

      <input v-model="form.companyName" placeholder="Şirket adı" class="border border-black/15 rounded-xl px-3 py-2" />
      <input v-model="form.email" type="email" placeholder="Email" class="border border-black/15 rounded-xl px-3 py-2" />

      <button class="border border-black rounded-xl px-3 py-2 font-medium disabled:opacity-50" :disabled="loading" @click="submit">
        <span v-if="!loading">Hesap oluştur</span>
        <span v-else>Oluşturuluyor...</span>
      </button>

      <p v-if="sent" class="text-sm">Tamam. Magic link gönderildi. Mailini kontrol et.</p>
      <p v-if="err" class="text-sm text-red-600">{{ err }}</p>

      <NuxtLink to="/" class="text-sm underline opacity-80">Geri</NuxtLink>
    </div>
  </div>
</template>
