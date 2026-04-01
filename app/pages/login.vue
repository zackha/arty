<script setup lang="ts">
import { toast } from "vue-sonner";

const user = useSupabaseUser();
const { signInWithPassword, sendMagicLink, sendResetLink, updatePassword } = useAuth();

const isRecovery = computed(() => String(useRoute().query.mode || "").toLowerCase() === "recovery");

useSeoMeta({ title: "Skarp" });

const email = ref("");
const password = ref("");
const newPassword = ref("");

const pending = ref(false);

const run = async (fn: () => Promise<AuthResult>) => {
  if (pending.value) return;
  pending.value = true;
  try {
    const res = await fn();
    if (res.message) (res.ok ? toast.success : toast.error)(res.message);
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

watchEffect(() => {
  if (isRecovery.value || !user.value) return;
  navigateTo(user.value.user_metadata?.onboarding_done ? "/" : "/onboarding");
});
</script>

<template>
  <UiAuthLayout>
    <section class="mx-auto w-full max-w-xl px-6">
      <div class="mx-auto flex w-full max-w-md flex-col items-center p-12">
        <div class="mb-5 flex size-10 text-zinc-900">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="size-full" fill="none">
            <path
              fill="currentColor"
              fill-rule="evenodd"
              d="M32 5.082A18.98 18.98 0 0 0 19.048 0C8.528 0 0 8.528 0 19.048A18.98 18.98 0 0 0 5.082 32 18.98 18.98 0 0 0 0 44.952C0 55.472 8.528 64 19.048 64A18.98 18.98 0 0 0 32 58.919 18.98 18.98 0 0 0 44.952 64C55.472 64 64 55.472 64 44.952A18.98 18.98 0 0 0 58.919 32 18.98 18.98 0 0 0 64 19.048C64 8.528 55.472 0 44.952 0A18.98 18.98 0 0 0 32 5.082Zm-.05 12.105a5.76 5.76 0 0 0-5.76 5.76v17.28a5.76 5.76 0 1 0 11.52 0v-17.28a5.76 5.76 0 0 0-5.76-5.76Z"
              clip-rule="evenodd"></path>
          </svg>
        </div>
        <p class="text-center text-4xl leading-tight font-semibold text-zinc-500">
          {{ isRecovery ? "Yeni şifreni belirle." : "Daha düzenli ve verimli ekip çalışması." }}&nbsp;<span class="text-black">{{ isRecovery ? "Hesabına geri dön." : "Hepsi tek yerde." }}</span>
        </p>

        <div v-if="isRecovery" class="mt-6 flex w-full flex-col gap-3">
          <input
            v-model="newPassword"
            type="password"
            minlength="8"
            autocomplete="new-password"
            placeholder="Yeni şifre"
            class="h-14 w-full rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25" />

          <button
            type="button"
            class="flex w-full cursor-pointer items-center justify-center rounded-xl bg-neutral-800 px-10 py-4 text-neutral-100 transition hover:bg-neutral-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="pending"
            @click="onUpdatePassword">
            Şifreyi güncelle
          </button>

          <NuxtLink to="/login" class="pt-1 text-center text-sm text-zinc-500 transition hover:text-zinc-900">Normal girişe dön</NuxtLink>
        </div>

        <form v-else class="mt-6 flex w-full flex-col gap-3" @submit.prevent="onLogin">
          <input
            v-model="email"
            type="email"
            maxlength="255"
            autocomplete="email"
            placeholder="Email"
            class="h-14 w-full rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25" />

          <input
            v-model="password"
            type="password"
            minlength="6"
            autocomplete="current-password"
            placeholder="Şifre"
            class="h-14 w-full rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25" />

          <button
            type="submit"
            class="flex w-full cursor-pointer items-center justify-center rounded-xl bg-neutral-800 px-10 py-4 text-neutral-100 transition hover:bg-neutral-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="pending"
            data-testid="login">
            Giriş yap
          </button>

          <button
            type="button"
            class="w-full cursor-pointer rounded-xl border border-black/10 px-10 py-4 text-base font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="pending"
            @click="onMagic">
            Magic link ile devam et
          </button>

          <button type="button" class="text-sm text-zinc-500 transition hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-50" :disabled="pending" @click="onReset">
            Şifremi unuttum
          </button>

          <small class="mt-3 w-full text-center text-[11px] leading-relaxed text-zinc-500">
            “Giriş yap” butonuna tıklayarak Skarp'ın
            <a class="transition-colors hover:text-zinc-900" href="https://google.com/terms" rel="noopener noreferrer" target="_blank">Kullanım Koşulları</a>
            ve
            <a class="transition-colors hover:text-zinc-900" href="https://google.com/privacy" rel="noopener noreferrer" target="_blank">Gizlilik Politikası</a>
            metinlerini kabul etmiş olursun.
          </small>
        </form>
      </div>
    </section>
  </UiAuthLayout>
</template>
