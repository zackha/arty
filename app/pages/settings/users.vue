<script setup lang="ts">
const form = reactive({ firstName: "", lastName: "", email: "" });
const loading = ref(false);
const sent = ref(false);
const err = ref("");
const supabase = useSupabaseClient();

const invite = async () => {
  loading.value = true;
  err.value = "";
  sent.value = false;
  try {
    await $fetch("/api/org/users/create", { method: "POST", body: form });
    await supabase.auth.signInWithOtp({
      email: form.email,
      options: { emailRedirectTo: `${location.origin}/confirm` },
    });
    sent.value = true;
    form.firstName = "";
    form.lastName = "";
    form.email = "";
  } catch (e: any) {
    err.value = e?.data?.statusMessage || e?.message || "Bir hata oluştu";
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="min-h-screen p-6">
    <div class="max-w-2xl mx-auto border border-black/10 rounded-2xl p-6 flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-semibold">Kullanıcı Ekle</h1>
        <NuxtLink to="/" class="text-sm underline opacity-80">Geri</NuxtLink>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <input v-model="form.firstName" placeholder="Ad" class="border border-black/15 rounded-xl px-3 py-2" />
        <input v-model="form.lastName" placeholder="Soyad" class="border border-black/15 rounded-xl px-3 py-2" />
      </div>

      <input v-model="form.email" type="email" placeholder="Email" class="border border-black/15 rounded-xl px-3 py-2" />

      <button
        class="border border-black rounded-xl px-3 py-2 font-medium disabled:opacity-50"
        :disabled="loading || !form.firstName || !form.lastName || !form.email"
        @click="invite"
      >
        <span v-if="!loading">Davet gönder</span>
        <span v-else>Gönderiliyor...</span>
      </button>

      <p v-if="sent" class="text-sm">Tamam. Kullanıcıya giriş linki gönderildi.</p>
      <p v-if="err" class="text-sm text-red-600">{{ err }}</p>
    </div>
  </div>
</template>
