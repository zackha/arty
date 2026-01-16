<!-- app/pages/register.vue -->
<script setup lang="ts">
const form = reactive({ firstName: "", lastName: "", companyName: "", email: "" });

const submit = async () => {
  await $fetch("/api/auth/register", { method: "POST", body: { ...form } });
  await useSupabaseClient().auth.signInWithOtp({
    email: form.email.trim(),
    options: { emailRedirectTo: `${location.origin}/confirm` },
  });
};
</script>

<template>
  <div class="flex flex-col space-y-3">
    <input v-model="form.firstName" placeholder="Ad" class="border border-black/20 px-3 py-2 outline-none" />
    <input v-model="form.lastName" placeholder="Soyad" class="border border-black/20 px-3 py-2 outline-none" />
    <input v-model="form.companyName" placeholder="Organizasyon adı" class="border border-black/20 px-3 py-2 outline-none" />
    <input v-model="form.email" type="email" placeholder="Email" class="border border-black/20 px-3 py-2 outline-none" />
    <button type="submit" class="cursor-pointer bg-red-600 hover:bg-red-500 text-white p-3 font-semibold" @click="submit">Hesap oluştur</button>
    <p>
      Zaten hesabın var mı?
      <NuxtLink to="/login" class="underline">Giriş yap</NuxtLink>
    </p>
  </div>
</template>
