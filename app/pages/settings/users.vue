<script setup lang="ts">
const supabase = useSupabaseClient();

const form = reactive({
  firstName: "",
  lastName: "",
  email: "",
});

const reset = () => Object.assign(form, { firstName: "", lastName: "", email: "" });

const create = async () => {
  await $fetch("/api/org/users/create", { method: "POST", body: { ...form } });
  await supabase.auth.signInWithOtp({
    email: form.email,
    options: { emailRedirectTo: `${location.origin}/confirm` },
  });
  reset();
};
</script>

<template>
  <div class="flex flex-col space-y-3">
    <div class="flex items-center justify-between">
      <h1 class="font-semibold">Kullanıcı Ekle</h1>
      <NuxtLink to="/settings" class="underline opacity-80">Geri</NuxtLink>
    </div>

    <div class="flex flex-col space-y-2">
      <input v-model="form.firstName" placeholder="Ad" class="border border-black/20 px-3 py-1 outline-none" />
      <input v-model="form.lastName" placeholder="Soyad" class="border border-black/20 px-3 py-1 outline-none" />
      <input v-model="form.email" type="email" placeholder="Email" class="border border-black/20 px-3 py-1 outline-none" />
      <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500 disabled:opacity-50" :disabled="!form.firstName || !form.lastName || !form.email" @click="create">
        Kullanıcı Ekle
      </button>
    </div>
  </div>
</template>
