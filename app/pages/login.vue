<!-- app/pages/login.vue -->
<script setup lang="ts">
const email = ref("");
const send = () =>
  useSupabaseClient().auth.signInWithOtp({
    email: email.value.trim(),
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${useRequestURL().origin}/confirm`,
    },
  });
</script>

<template>
  <div class="flex flex-col space-y-3">
    <input v-model="email" required maxlength="255" autocomplete="email" placeholder="Email" class="border border-black/20 px-3 py-2 outline-none" />
    <button class="cursor-pointer bg-red-600 hover:bg-red-500 text-white p-3 font-semibold" @click="send">Magic link gönder</button>
    <p>
      Hesabın yok mu?
      <NuxtLink to="/register" class="underline">Kayıt ol</NuxtLink>
    </p>
  </div>
</template>
