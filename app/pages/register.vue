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
  <main>
    <h1>Register</h1>

    <form @submit.prevent="onSubmit">
      <label>
        <span>İsim</span>
        <input v-model="name" required maxlength="100" autocomplete="name" />
      </label>

      <label>
        <span>Email</span>
        <input v-model="email" type="email" required maxlength="255" autocomplete="email" />
      </label>

      <label>
        <span>Şifre</span>
        <input v-model="password" type="password" required minlength="8" maxlength="200" autocomplete="new-password" />
      </label>

      <button type="submit" :disabled="pending">
        {{ pending ? "Oluşturuluyor…" : "Hesap oluştur" }}
      </button>

      <p v-if="errorMsg">
        {{ errorMsg }}
      </p>
    </form>

    <p>
      Zaten hesabın var mı?
      <NuxtLink to="/login">Login</NuxtLink>
    </p>
  </main>
</template>
