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
  <main>
    <h1>Login</h1>

    <form @submit.prevent="onSubmit">
      <label>
        <span>Email</span>
        <input v-model="email" type="email" required maxlength="255" autocomplete="email" />
      </label>

      <label>
        <span>Şifre</span>
        <input v-model="password" type="password" required minlength="8" maxlength="200" autocomplete="current-password" />
      </label>

      <button type="submit" :disabled="pending">
        {{ pending ? "Giriş yapılıyor…" : "Giriş yap" }}
      </button>

      <p v-if="errorMsg">
        {{ errorMsg }}
      </p>
    </form>

    <p>
      Hesabın yok mu?
      <NuxtLink to="/register">Register</NuxtLink>
    </p>
  </main>
</template>
