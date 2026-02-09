<!-- app/pages/login.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const route = useRoute();
const ws = useWorkspace();
const {
  normalizeEmail,
  signInWithPassword: authSignInWithPassword,
  sendMagicLink: authSendMagicLink,
  sendResetLink: authSendResetLink,
  updatePassword: authUpdatePassword,
  redirectAfterAuth,
} = useAuth();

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

const fail = (message: string) => {
  successMessage.value = "";
  errorMessage.value = message;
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
  const nextEmail = normalizeEmail(email.value);
  if (!nextEmail || !password.value) return fail("Email ve şifre zorunlu.");

  await run("password", async () => {
    const message = await authSignInWithPassword(nextEmail, password.value);
    if (message) return message;
    await redirectAfterAuth();
  });
};

const sendMagicLink = async () => {
  const nextEmail = normalizeEmail(email.value);
  if (!nextEmail) return fail("Önce email gir.");

  await run("magic", async () => {
    await authSendMagicLink(nextEmail);
    return "Magic link gönderildi.";
  });
};

const sendResetLink = async () => {
  const nextEmail = normalizeEmail(email.value);
  if (!nextEmail) return fail("Şifre sıfırlama için email gir.");

  await run("reset", async () => {
    await authSendResetLink(nextEmail);
    return "Şifre sıfırlama linki gönderildi.";
  });
};

const updatePassword = async () => {
  if (!user.value) return fail("Yenileme oturumu bulunamadı. Linki tekrar iste.");

  const nextPassword = newPassword.value.trim();
  if (nextPassword.length < 8) return fail("Yeni şifre en az 8 karakter olmalı.");

  await run("update", async () => {
    await authUpdatePassword(nextPassword);
    await redirectAfterAuth();
  });
};

watchEffect(async () => {
  if (!user.value) return;

  if (route.query.mode === "recovery") await navigateTo("/login?mode=recovery");

  await navigateTo(user.value?.user_metadata?.onboarding_done ? "/" : "/onboarding");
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
