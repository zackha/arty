<script setup lang="ts">
const name = ref("");
const email = ref("");
const password = ref("");

const pending = ref(false);
const errorMsg = ref("");

const session = useUserSession();

async function onSubmit() {
  errorMsg.value = "";
  pending.value = true;

  try {
    await $fetch("/api/auth/register", {
      method: "POST",
      body: {
        name: name.value,
        email: email.value,
        password: password.value,
      },
    });

    await session.fetch();
    await navigateTo("/profile");
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.statusMessage || "Kayıt başarısız.";
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <form @submit.prevent="onSubmit" class="flex flex-col gap-3">
    <input v-model="name" required maxlength="100" autocomplete="name" placeholder="Organizasyon adı" class="border px-3 py-2 outline-none" />

    <input v-model="email" type="email" required maxlength="255" autocomplete="email" placeholder="Email" class="border px-3 py-2 outline-none" />

    <input v-model="password" type="password" required minlength="8" maxlength="200" autocomplete="new-password" placeholder="Şifre" class="border px-3 py-2 outline-none" />

    <button type="submit" :disabled="pending" class="border border-zinc-900 px-3 py-2 text-left disabled:opacity-50">
      {{ pending ? "Oluşturuluyor…" : "Hesap oluştur" }}
    </button>

    <p v-if="errorMsg" class="text-red-600">
      {{ errorMsg }}
    </p>
  </form>

  <p class="mt-4">
    Zaten hesabın var mı?
    <NuxtLink to="/login" class="underline">Login</NuxtLink>
  </p>
</template>
