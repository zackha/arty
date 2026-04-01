<script setup lang="ts">
import { toast } from "vue-sonner";

const route = useRoute();
const user = useSupabaseUser();
const auth = useAuth();

useSeoMeta({ title: "Skarp" });

const isRecovery = computed(() => String(route.query.mode || "").toLowerCase() === "recovery");
const email = ref("");
const password = ref("");
const newPassword = ref("");
const pending = ref(false);
const activeAction = ref<"login" | "magic" | "reset" | "update" | "">("");

watchEffect(() => {
  if (isRecovery.value || !user.value) return;
  navigateTo(user.value.user_metadata?.onboarding_done ? "/" : "/onboarding");
});

const submit = (type: "login" | "magic" | "reset" | "update") => {
  if (pending.value) return;

  const emailValue = email.value.trim();
  let request: Promise<AuthResult>;

  if (type === "login") {
    request = !emailValue || !password.value ? Promise.resolve({ ok: false, message: "Email ve şifre gerekli." }) : auth.signInWithPassword(emailValue, password.value);
  } else if (type === "magic") {
    request = !emailValue ? Promise.resolve({ ok: false, message: "Email gerekli." }) : auth.sendMagicLink(emailValue);
  } else if (type === "reset") {
    request = !emailValue ? Promise.resolve({ ok: false, message: "Email gerekli." }) : auth.sendResetLink(emailValue);
  } else {
    request = newPassword.value.length < 8 ? Promise.resolve({ ok: false, message: "Şifre en az 8 karakter olmalı." }) : auth.updatePassword(newPassword.value);
  }

  pending.value = true;
  activeAction.value = type;
  request
    .then((res) => {
      if (res.message) (res.ok ? toast.success : toast.error)(res.message);
    })
    .finally(() => {
      pending.value = false;
      activeAction.value = "";
    });
};
</script>

<template>
  <UiAuthLayout>
    <section class="relative min-h-screen w-full px-6">
      <div class="absolute top-1/2 left-1/2 flex w-full max-w-xl -translate-x-1/2 -translate-y-1/2 justify-center px-6">
        <div class="flex w-full max-w-lg flex-col items-center p-12">
          <div class="mb-5 flex size-20 text-zinc-900">
            <img src="/logo.svg" alt="Skarp" class="size-full" />
          </div>

          <p class="text-center text-3xl leading-tight font-semibold tracking-tight text-zinc-500">
            {{ isRecovery ? "Yeni şifreni belirle." : "Daha düzenli ve verimli ekip çalışması." }}&nbsp;<span class="text-black">{{
              isRecovery ? "Hesabına geri dön." : "Hepsi tek yerde."
            }}</span>
          </p>

          <div v-if="isRecovery" class="mt-6 flex w-full flex-col gap-3">
            <input
              v-model="newPassword"
              type="password"
              minlength="8"
              autocomplete="new-password"
              placeholder="Yeni şifre"
              class="h-14 w-full rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25 focus:shadow" />

            <button
              type="button"
              class="w-full cursor-pointer rounded-xl bg-neutral-800 px-10 py-4 text-base font-semibold text-neutral-100 transition hover:bg-neutral-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="activeAction === 'update'"
              @click="submit('update')">
              Şifreyi güncelle
            </button>

            <NuxtLink to="/login" class="pt-1 text-center text-sm text-zinc-500 transition hover:text-zinc-900">Normal girişe dön</NuxtLink>
          </div>

          <form v-else class="mt-6 flex w-full flex-col gap-3" @submit.prevent="submit('login')">
            <input
              v-model="email"
              type="email"
              maxlength="255"
              autocomplete="email"
              placeholder="Email"
              class="h-14 w-full rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25 focus:shadow-sm" />

            <input
              v-model="password"
              type="password"
              minlength="6"
              autocomplete="current-password"
              placeholder="Şifre"
              class="h-14 w-full rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25 focus:shadow-sm" />

            <button
              type="submit"
              class="relative w-full cursor-pointer rounded-xl bg-neutral-800 px-10 py-4 text-base font-semibold text-neutral-100 transition hover:bg-neutral-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="activeAction === 'login'"
              data-testid="login">
              <span class="button-label" :class="{ loading: activeAction === 'login' }">Giriş yap</span>
              <UiSpinner class="button-loader size-5" :class="{ loading: activeAction === 'login' }" />
            </button>

            <button
              type="button"
              class="relative w-full cursor-pointer rounded-xl border border-black/10 px-10 py-4 text-base font-semibold text-zinc-700 transition hover:bg-zinc-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="activeAction === 'magic'"
              @click="submit('magic')">
              <span class="button-label" :class="{ loading: activeAction === 'magic' }">Magic link ile devam et</span>
              <UiSpinner class="button-loader size-5" :class="{ loading: activeAction === 'magic' }" />
            </button>

            <button
              type="button"
              class="relative min-h-5 cursor-pointer text-sm text-zinc-500 transition hover:text-zinc-900 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="activeAction === 'reset'"
              @click="submit('reset')">
              <span class="button-label" :class="{ loading: activeAction === 'reset' }">Şifremi unuttum</span>
              <UiSpinner class="button-loader size-4 text-zinc-500" :class="{ loading: activeAction === 'reset' }" />
            </button>
          </form>
        </div>
      </div>
    </section>

    <small v-if="!isRecovery" class="absolute bottom-6 left-1/2 w-full max-w-xs -translate-x-1/2 px-6 text-center text-[11px] leading-relaxed text-zinc-400">
      Giriş yaparak Skarp'ın
      <a class="transition-colors hover:text-zinc-900 hover:underline" href="https://google.com/terms" rel="noopener noreferrer" target="_blank">Kullanım Koşulları</a>
      ve
      <a class="transition-colors hover:text-zinc-900 hover:underline" href="https://google.com/privacy" rel="noopener noreferrer" target="_blank">Gizlilik Politikası</a>
      metinlerini kabul etmiş olursun.
    </small>
  </UiAuthLayout>
</template>

<style scoped>
.button-label {
  position: relative;
  z-index: 1;
  display: flex;
  min-height: 1.25rem;
  align-items: center;
  justify-content: center;
  transition:
    transform 0.2s ease,
    opacity 0.2s ease;
}

.button-label.loading {
  opacity: 0;
  transform: translateY(12px) scale(0.75);
}

.button-loader {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 20px;
  height: 20px;
  opacity: 0;
  transform: translate(-50%, calc(-50% - 12px)) scale(0.75);
  transition:
    transform 0.2s ease,
    opacity 0.2s ease;
}

.button-loader.loading {
  opacity: 1;
  transform: translate(-50%, -50%);
}
</style>
