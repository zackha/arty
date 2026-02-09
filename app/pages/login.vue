<!-- app/pages/login.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const route = useRoute();
const ws = useWorkspace();

type Action = "password" | "magic" | "reset" | "update";

const email = ref("");
const password = ref("");
const newPassword = ref("");
const errorMessage = ref("");
const successMessage = ref("");
const loading = ref<Action | null>(null);

const isRecoveryMode = computed(() => route.query.mode === "recovery");

const clearMessages = () => {
  errorMessage.value = "";
  successMessage.value = "";
};

watch(isRecoveryMode, clearMessages);

const appOrigin = () => (process.client ? window.location.origin : useRequestURL().origin);
const normalizeEmail = () => email.value.trim().toLowerCase();
const statusOf = (error: any) => Number(error?.statusCode ?? error?.status ?? error?.response?.status ?? error?.data?.statusCode ?? 0);
const fail = (message: string) => {
  successMessage.value = "";
  errorMessage.value = message;
};

const goNext = async () => {
  try {
    await ws.ensure();
  } catch (error: any) {
    if (statusOf(error) === 404) {
      await navigateTo("/onboarding");
      return;
    }
    throw error;
  }

  await navigateTo(ws.me.value ? "/" : "/onboarding");
};

const run = async (action: Action, fn: () => Promise<string | void>) => {
  loading.value = action;
  clearMessages();

  try {
    const message = await fn();
    if (message) successMessage.value = message;
  } catch (error: any) {
    fail(error?.message || "İşlem başarısız.");
  } finally {
    loading.value = null;
  }
};

const signInWithPassword = async () => {
  const nextEmail = normalizeEmail();
  if (!nextEmail || !password.value) return fail("Email ve şifre zorunlu.");

  await run("password", async () => {
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: nextEmail,
      password: password.value,
    });

    if (signInError) {
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: nextEmail,
        password: password.value,
        options: {
          emailRedirectTo: `${appOrigin()}/confirm`,
        },
      });

      if (signUpError) throw signInError;

      const identities = signUpData.user?.identities ?? [];
      if (identities.length === 0) {
        throw new Error("Bu email zaten kayıtlı. Şifreni kontrol et.");
      }

      if (!signUpData.session) return "Kayıt oluşturuldu. Email doğrulama linkini kontrol et.";
    }

    await goNext();
  });
};

const sendMagicLink = async () => {
  const nextEmail = normalizeEmail();
  if (!nextEmail) return fail("Önce email gir.");

  await run("magic", async () => {
    const { error } = await supabase.auth.signInWithOtp({
      email: nextEmail,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${appOrigin()}/confirm`,
      },
    });
    if (error) throw error;

    return "Magic link gönderildi.";
  });
};

const sendResetLink = async () => {
  const nextEmail = normalizeEmail();
  if (!nextEmail) return fail("Şifre sıfırlama için email gir.");

  await run("reset", async () => {
    const { error } = await supabase.auth.resetPasswordForEmail(nextEmail, {
      redirectTo: `${appOrigin()}/confirm?mode=recovery`,
    });
    if (error) throw error;

    return "Şifre sıfırlama linki gönderildi.";
  });
};

const updatePassword = async () => {
  if (!user.value) return fail("Yenileme oturumu bulunamadı. Linki tekrar iste.");

  const nextPassword = newPassword.value.trim();
  if (nextPassword.length < 8) return fail("Yeni şifre en az 8 karakter olmalı.");

  await run("update", async () => {
    const { error } = await supabase.auth.updateUser({ password: nextPassword });
    if (error) throw error;

    await goNext();
  });
};

watchEffect(async () => {
  const u = user.value;
  if (!u) return;

  if (isRecoveryMode.value) {
    await navigateTo("/login?mode=recovery");
    return;
  }

  await ws.ensure();
  await navigateTo(ws.me.value ? "/" : "/onboarding");
});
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
