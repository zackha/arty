<!-- app/pages/login.vue -->
<script setup lang="ts">
const route = useRoute();
const user = useSupabaseUser();
const isRecoveryMode = computed(() => String(route.query.mode || "").toLowerCase() === "recovery");
const { signInWithPassword, sendMagicLink, sendResetLink, updatePassword } = useAuth();

const email = ref("");
const password = ref("");
const newPassword = ref("");

const pending = ref(false);
const message = ref<string | null>(null);

const run = async (fn: () => Promise<{ ok: boolean; message?: string }>) => {
  if (pending.value) return;
  pending.value = true;
  message.value = null;
  try {
    const res = await fn();
    if (res?.message) message.value = res.message;
  } finally {
    pending.value = false;
  }
};

const onLogin = () =>
  run(async () => {
    if (!email.value || !password.value) return { ok: false, message: "Email ve şifre gerekli." };
    return await signInWithPassword(email.value.trim(), password.value);
  });

const onMagic = () =>
  run(async () => {
    if (!email.value) return { ok: false, message: "Email gerekli." };
    return await sendMagicLink(email.value.trim());
  });

const onReset = () =>
  run(async () => {
    if (!email.value) return { ok: false, message: "Email gerekli." };
    return await sendResetLink(email.value.trim());
  });

const onUpdatePassword = () =>
  run(async () => {
    if (newPassword.value.length < 8) return { ok: false, message: "Şifre en az 8 karakter olmalı." };
    return await updatePassword(newPassword.value);
  });

watchEffect(() => {
  if (isRecoveryMode.value) return;

  if (user.value === undefined) return;
  if (!user.value) return;

  const done = !!user.value.user_metadata?.onboarding_done;
  navigateTo(done ? "/" : "/onboarding");
});
</script>

<template>
  <AuthLayout>
    <section class="w-full max-w-sm space-y-4 text-left">
      <header class="space-y-1">
        <h1 class="text-sm font-semibold tracking-tight">
          {{ isRecoveryMode ? "Yeni şifre belirle" : "Giriş yap" }}
        </h1>
        <p class="text-[11px] text-black/55">
          {{ isRecoveryMode ? "Hesabın için yeni şifre gir." : "Email ve şifre ile giriş yap veya magic link kullan." }}
        </p>
      </header>

      <p v-if="message" class="rounded-md border border-black/10 bg-white px-3 py-2 text-[11px] text-black/70">
        {{ message }}
      </p>

      <div v-if="isRecoveryMode" class="space-y-3">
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

        <NuxtLink to="/login" class="inline-block text-[11px] text-black/50 underline underline-offset-2"> Normal girişe dön </NuxtLink>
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
