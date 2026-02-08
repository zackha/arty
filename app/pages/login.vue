<!-- app/pages/login.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const route = useRoute();
const redirectInfo = useSupabaseCookieRedirect();

const email = ref("");
const password = ref("");
const newPassword = ref("");
const errorMessage = ref("");
const successMessage = ref("");
const loading = ref<"password" | "magic" | "reset" | "update" | null>(null);

const isRecoveryMode = computed(() => String(route.query.mode ?? "").toLowerCase() === "recovery");

watch(isRecoveryMode, () => {
  errorMessage.value = "";
  successMessage.value = "";
});

const appOrigin = () => (process.client ? window.location.origin : useRequestURL().origin);
const normalizeEmail = () => email.value.trim().toLowerCase();
const setError = (message: string) => {
  successMessage.value = "";
  errorMessage.value = message;
};
const setSuccess = (message: string) => {
  errorMessage.value = "";
  successMessage.value = message;
};

const signInWithPassword = async () => {
  const nextEmail = normalizeEmail();
  if (!nextEmail || !password.value) {
    setError("Email ve şifre zorunlu.");
    return;
  }

  loading.value = "password";
  errorMessage.value = "";
  successMessage.value = "";

  const { error } = await supabase.auth.signInWithPassword({
    email: nextEmail,
    password: password.value,
  });

  loading.value = null;

  if (error) {
    setError(error.message);
    return;
  }

  await navigateTo(redirectInfo.pluck() || "/");
};

const sendMagicLink = async () => {
  const nextEmail = normalizeEmail();
  if (!nextEmail) {
    setError("Önce email gir.");
    return;
  }

  loading.value = "magic";
  errorMessage.value = "";
  successMessage.value = "";

  const { error } = await supabase.auth.signInWithOtp({
    email: nextEmail,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${appOrigin()}/confirm`,
    },
  });

  loading.value = null;

  if (error) {
    setError(error.message);
    return;
  }

  setSuccess("Magic link gönderildi.");
};

const sendResetLink = async () => {
  const nextEmail = normalizeEmail();
  if (!nextEmail) {
    setError("Şifre sıfırlama için email gir.");
    return;
  }

  loading.value = "reset";
  errorMessage.value = "";
  successMessage.value = "";

  const { error } = await supabase.auth.resetPasswordForEmail(nextEmail, {
    redirectTo: `${appOrigin()}/confirm?mode=recovery`,
  });

  loading.value = null;

  if (error) {
    setError(error.message);
    return;
  }

  setSuccess("Şifre sıfırlama linki gönderildi.");
};

const updatePassword = async () => {
  if (!user.value) {
    setError("Yenileme oturumu bulunamadı. Linki tekrar iste.");
    return;
  }

  if (newPassword.value.trim().length < 8) {
    setError("Yeni şifre en az 8 karakter olmalı.");
    return;
  }

  loading.value = "update";
  errorMessage.value = "";
  successMessage.value = "";

  const { error } = await supabase.auth.updateUser({ password: newPassword.value.trim() });

  loading.value = null;

  if (error) {
    setError(error.message);
    return;
  }

  setSuccess("Şifren güncellendi. Yönlendiriliyorsun...");
  await navigateTo(redirectInfo.pluck() || "/");
};
</script>

<template>
  <AuthLayout>
    <section class="w-full max-w-sm space-y-4 text-left">
      <header class="space-y-1">
        <h1 class="text-sm font-semibold tracking-tight">{{ isRecoveryMode ? "Yeni şifre belirle" : "Giriş yap" }}</h1>
        <p class="text-[11px] text-black/55">
          {{ isRecoveryMode ? "Hesabın için yeni şifre gir." : "Email ve şifre ile giriş yap. İstersen magic link de kullanabilirsin." }}
        </p>
      </header>

      <div v-if="isRecoveryMode" class="space-y-3">
        <input
          v-model="newPassword"
          type="password"
          minlength="8"
          required
          autocomplete="new-password"
          placeholder="Yeni şifre"
          class="w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-black/40"
        />
        <button
          type="button"
          class="w-full rounded-md bg-black px-3 py-2 text-[11px] font-semibold text-white hover:bg-black/90 disabled:opacity-50"
          :disabled="loading === 'update'"
          @click="updatePassword"
        >
          {{ loading === "update" ? "Kaydediliyor..." : "Şifreyi güncelle" }}
        </button>
        <NuxtLink to="/login" class="inline-block text-[11px] text-black/50 underline underline-offset-2">Normal girişe dön</NuxtLink>
      </div>

      <form v-else class="space-y-3" @submit.prevent="signInWithPassword">
        <input
          v-model="email"
          type="email"
          required
          maxlength="255"
          autocomplete="email"
          placeholder="Email"
          class="w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-black/40"
        />
        <input
          v-model="password"
          type="password"
          required
          minlength="6"
          autocomplete="current-password"
          placeholder="Şifre"
          class="w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-black/40"
        />
        <button
          type="submit"
          class="w-full rounded-md bg-black px-3 py-2 text-[11px] font-semibold text-white hover:bg-black/90 disabled:opacity-50"
          :disabled="loading === 'password'"
        >
          {{ loading === "password" ? "Giriş yapılıyor..." : "Giriş yap" }}
        </button>
        <div class="flex items-center justify-between text-[11px] text-black/50">
          <button type="button" class="cursor-pointer underline underline-offset-2 disabled:opacity-50" :disabled="loading !== null" @click="sendResetLink">Şifre sıfırla</button>
          <button type="button" class="cursor-pointer underline underline-offset-2 disabled:opacity-50" :disabled="loading !== null" @click="sendMagicLink">Magic link</button>
        </div>
      </form>

      <p v-if="errorMessage" class="text-[11px] text-red-600">{{ errorMessage }}</p>
      <p v-if="successMessage" class="text-[11px] text-emerald-700">{{ successMessage }}</p>
    </section>
  </AuthLayout>
</template>
