<script setup lang="ts">
const email = ref("");
const password = ref("");

const pending = ref(false);
const errorMsg = ref("");

const session = useUserSession();

async function onSubmit() {
  errorMsg.value = "";
  pending.value = true;

  try {
    await $fetch("/api/auth/login", {
      method: "POST",
      body: {
        email: email.value,
        password: password.value,
      },
    });

    await session.fetch();
    await navigateTo("/profile");
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.statusMessage || "Giriş başarısız.";
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <div>
    <form @submit.prevent="onSubmit" class="flex flex-col gap-3">
      <input v-model="email" type="email" required maxlength="255" autocomplete="email" placeholder="Email" class="border border-black/20 px-3 py-2" />

      <input
        v-model="password"
        type="password"
        required
        minlength="8"
        maxlength="200"
        autocomplete="current-password"
        placeholder="Şifre"
        class="border border-black/20 px-3 py-2"
      />

      <button type="submit" :disabled="pending" class="cursor-pointer bg-red-600 hover:bg-red-500 text-white p-3 font-semibold disabled:opacity-50">
        {{ pending ? "Giriş yapılıyor…" : "Giriş yap" }}
      </button>

      <p v-if="errorMsg" class="text-red-600">
        {{ errorMsg }}
      </p>
    </form>

    <p class="mt-4">
      Hesabın yok mu?
      <NuxtLink to="/register" class="underline">Kayıt ol</NuxtLink>
    </p>
  </div>
</template>
