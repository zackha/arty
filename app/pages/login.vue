<!-- app/pages/login.vue -->
<script setup lang="ts">
const route = useRoute();
const user = useSupabaseUser();
const { signInWithPassword, sendMagicLink, sendResetLink, updatePassword } = useAuth();

const isRecovery = computed(() => String(route.query.mode || "").toLowerCase() === "recovery");

const email = ref("");
const password = ref("");
const newPassword = ref("");

const pending = ref(false);
const message = ref<string | null>(null);

type Result = { ok: boolean; message?: string };

const run = async (fn: () => Promise<Result>) => {
  if (pending.value) return;
  pending.value = true;
  message.value = null;
  try {
    const res = await fn();
    message.value = res.message ?? null;
  } finally {
    pending.value = false;
  }
};

const onLogin = () =>
  run(async () => {
    if (!email.value || !password.value) return { ok: false, message: "Email ve şifre gerekli." };
    return signInWithPassword(email.value.trim(), password.value);
  });

const onMagic = () =>
  run(async () => {
    if (!email.value) return { ok: false, message: "Email gerekli." };
    return sendMagicLink(email.value.trim());
  });

const onReset = () =>
  run(async () => {
    if (!email.value) return { ok: false, message: "Email gerekli." };
    return sendResetLink(email.value.trim());
  });

const onUpdatePassword = () =>
  run(async () => {
    if (newPassword.value.length < 8) return { ok: false, message: "Şifre en az 8 karakter olmalı." };
    return updatePassword(newPassword.value);
  });

// logged-in kullanıcı login sayfasına gelirse -> recovery değilse yönlendir
watchEffect(() => {
  if (isRecovery.value) return;
  if (!user.value) return;

  navigateTo(user.value.user_metadata?.onboarding_done ? "/" : "/onboarding");
});
</script>

<template>
  <AuthLayout>
    <section class="w-full max-w-sm space-y-4 text-left">
      <header class="space-y-1">
        <h1 class="text-sm font-semibold tracking-tight">{{ isRecovery ? "Yeni şifre belirle" : "Giriş yap" }}</h1>
        <p class="text-[11px] text-black/55">
          {{ isRecovery ? "Hesabın için yeni şifre gir." : "Email ve şifre ile giriş yap veya magic link kullan." }}
        </p>
      </header>

      <p v-if="message" class="rounded-md border border-black/10 bg-white px-3 py-2 text-[11px] text-black/70">
        {{ message }}
      </p>

      <div v-if="isRecovery" class="space-y-3">
        <input
          v-model="newPassword"
          type="password"
          minlength="8"
          autocomplete="new-password"
          placeholder="Yeni şifre"
          class="w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-black/40"
        />
        <button type="button" class="w-full rounded-md bg-black px-3 py-2 text-[11px] font-semibold text-white disabled:opacity-50" :disabled="pending" @click="onUpdatePassword">
          Şifreyi güncelle
        </button>

        <NuxtLink to="/login" class="inline-block text-[11px] text-black/50 underline underline-offset-2">Normal girişe dön</NuxtLink>
      </div>

      <form v-else class="space-y-3" @submit.prevent="onLogin">
        <input
          v-model="email"
          type="email"
          maxlength="255"
          autocomplete="email"
          placeholder="Email"
          class="w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-black/40"
        />
        <input
          v-model="password"
          type="password"
          minlength="6"
          autocomplete="current-password"
          placeholder="Şifre"
          class="w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-black/40"
        />

        <button type="submit" class="w-full rounded-md bg-black px-3 py-2 text-[11px] font-semibold text-white disabled:opacity-50" :disabled="pending">Giriş yap</button>

        <div class="flex items-center justify-between text-[11px] text-black/50">
          <button type="button" class="cursor-pointer underline underline-offset-2 disabled:opacity-50" :disabled="pending" @click="onReset">Şifre sıfırla</button>
          <button type="button" class="cursor-pointer underline underline-offset-2 disabled:opacity-50" :disabled="pending" @click="onMagic">Magic link</button>
        </div>
      </form>
    </section>
  </AuthLayout>
</template>
