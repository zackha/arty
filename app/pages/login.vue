<script setup lang="ts">
definePageMeta({ middleware: "auth" });

const route = useRoute();
const auth = useAuth();
const { isElectron, titleStrip: strip } = useDesktopPlatform();

useSeoMeta({ title: "Arty" });

const RESEND_SECONDS = 60;
const SENT_WHAT: Record<AuthSentKind, string> = {
  login: "giriş bağlantısını",
  signup: "kayıt bağlantısını",
  reset: "şifre sıfırlama bağlantısını",
};

const isRecovery = computed(() => String(route.query.mode || "").toLowerCase() === "recovery");
const email = ref("");
const password = ref("");
const newPassword = ref("");
const usesPassword = ref(false);
const pending = ref(false);
const emailError = ref("");
const passwordError = ref("");
const sentKind = ref<AuthSentKind>();
const resendIn = ref(0);

const emailInput = useTemplateRef("emailField");
const passwordInput = useTemplateRef("passwordField");
const newPasswordInput = useTemplateRef("newPasswordField");

const title = computed(() => {
  if (sentKind.value) return sentKind.value === "signup" ? "Hesabını doğrula" : "Emailini kontrol et";
  return isRecovery.value ? "Yeni şifreni belirle" : "Arty'ye giriş yap";
});
const subtitle = computed(() => {
  if (isRecovery.value) return "Şifren en az 8 karakter olmalı. Kaydettiğinde hesabına giriş yaparsın.";
  return usesPassword.value ? "Email adresin ve şifrenle devam et." : "Emailine bir giriş bağlantısı göndereceğiz.";
});

let resendTimer: ReturnType<typeof setInterval> | undefined;
const startResendTimer = () => {
  clearInterval(resendTimer);
  resendIn.value = RESEND_SECONDS;
  resendTimer = setInterval(() => {
    resendIn.value--;
    if (resendIn.value <= 0) clearInterval(resendTimer);
  }, 1000);
};
onBeforeUnmount(() => clearInterval(resendTimer));

onMounted(() => (isRecovery.value ? newPasswordInput : emailInput).value?.focus());

const failEmail = (message: string) => {
  emailError.value = message;
  emailInput.value?.focus();
};

const failPassword = (message: string) => {
  passwordError.value = message;
  (isRecovery.value ? newPasswordInput : passwordInput).value?.select();
};

const emailIsValid = (missingMessage: string) => {
  emailError.value = passwordError.value = "";
  if (!email.value.trim()) failEmail(missingMessage);
  else if (emailInput.value?.validity.typeMismatch) failEmail("Geçerli bir email adresi yaz.");
  else return true;
  return false;
};

// What goes wrong shows under the field to change; a sent mail swaps the form for what to do next.
const run = (request: Promise<AuthResult>, fail: (message: string) => void) => {
  pending.value = true;
  return request
    .then((res) => {
      if (!res.ok) return fail(res.message);
      if (res.sent) {
        sentKind.value = res.sent;
        startResendTimer();
      } else if (res.message) push.success(res.message);
    })
    .finally(() => (pending.value = false));
};

const submitLogin = () => {
  if (pending.value || !emailIsValid("Email adresini yaz.")) return;
  if (!usesPassword.value) return run(auth.sendMagicLink(email.value.trim()), failEmail);
  if (!password.value) return failPassword("Şifreni yaz.");
  return run(auth.signInWithPassword(email.value.trim(), password.value), failPassword);
};

const sendReset = () => {
  if (pending.value || !emailIsValid("Şifre sıfırlama bağlantısı için email adresini yaz.")) return;
  return run(auth.sendResetLink(email.value.trim()), failEmail);
};

const submitRecovery = () => {
  if (pending.value) return;
  if (newPassword.value.length < 8) return failPassword("Şifre en az 8 karakter olmalı.");
  return run(auth.updatePassword(newPassword.value), failPassword);
};

const resend = () => {
  startResendTimer();
  const address = email.value.trim();
  (sentKind.value === "reset" ? auth.sendResetLink(address) : auth.sendMagicLink(address)).then((res) => {
    if (!res.ok) push.error(res.message);
  });
};

const toggleLoginMode = async () => {
  emailError.value = passwordError.value = "";
  usesPassword.value = !usesPassword.value;
  if (!usesPassword.value) password.value = "";
  await nextTick();
  (usesPassword.value && email.value ? passwordInput : emailInput).value?.focus();
};

const useOtherEmail = async () => {
  clearInterval(resendTimer);
  sentKind.value = undefined;
  await nextTick();
  emailInput.value?.select();
};
</script>

<template>
  <UiAuthLayout>
    <div class="fixed inset-0 grid text-left lg:grid-cols-[minmax(0,1fr)_40rem]" :style="strip ? { top: `calc(${strip}px - 0.75rem)` } : undefined">
      <UiBrandPanel :active="pending" />

      <!-- The form sits on the window's true centre and the legal line under it, however short the window gets -->
      <div class="grid min-h-0 grid-rows-[1fr_auto_1fr] justify-items-center overflow-y-auto p-6">
        <main class="row-start-2 w-full max-w-90" data-reveal>
          <img src="/logo.svg" alt="Arty" class="mb-6 size-11 lg:hidden" />

          <h1 class="text-[1.75rem] leading-[1.15] font-medium tracking-[-0.032em]">{{ title }}</h1>
          <p class="mt-2 text-[0.9375rem] text-black/55">
            <template v-if="sentKind">
              <b class="font-medium wrap-anywhere text-black">{{ email.trim() }}</b> adresine {{ SENT_WHAT[sentKind] }} gönderdik.
              <template v-if="sentKind !== 'reset'">{{ isElectron ? "Bağlantıya tıkladığında Arty açılır." : "Bağlantıyı bu cihazda aç." }}</template>
            </template>
            <template v-else>{{ subtitle }}</template>
          </p>

          <template v-if="sentKind">
            <div class="mt-5 flex items-center justify-center gap-3 text-sm font-medium text-black/55">
              <button
                type="button"
                class="cursor-pointer tabular-nums hover:text-black disabled:cursor-default disabled:hover:text-black/55"
                :disabled="resendIn > 0"
                @click="resend">
                {{ resendIn > 0 ? `Tekrar gönder · ${Math.floor(resendIn / 60)}:${String(resendIn % 60).padStart(2, "0")}` : "Tekrar gönder" }}
              </button>
              <span class="size-0.75 rounded-full bg-black/25" aria-hidden="true" />
              <button type="button" class="cursor-pointer hover:text-black" @click="useOtherEmail">Başka email kullan</button>
            </div>
          </template>

          <template v-else-if="isRecovery">
            <form class="mt-6 flex flex-col" novalidate @submit.prevent="submitRecovery">
              <div class="flex flex-col gap-1.5">
                <label for="new-password" class="text-[0.8125rem] font-medium">Yeni şifre</label>
                <UiPasswordInput
                  id="new-password"
                  ref="newPasswordField"
                  v-model="newPassword"
                  autocomplete="new-password"
                  :aria-invalid="Boolean(passwordError)"
                  :aria-describedby="passwordError ? 'password-error' : undefined"
                  @input="passwordError = ''" />
                <p v-if="passwordError" id="password-error" role="alert" class="text-[0.8125rem] text-red-600">{{ passwordError }}</p>
              </div>

              <button type="submit" class="button mt-4 h-11 w-full bg-blue-500 text-[0.9375rem]" :disabled="pending">
                <span class="btn-label" :class="{ loading: pending }">Şifreyi güncelle</span>
                <UiSpinner class="btn-loader size-5" :class="{ loading: pending }" />
              </button>
            </form>

            <div class="mt-4 text-center text-sm font-medium">
              <NuxtLink to="/login" class="text-black/55 hover:text-black">Normal girişe dön</NuxtLink>
            </div>
          </template>

          <template v-else>
            <form class="mt-6 flex flex-col" novalidate @submit.prevent="submitLogin">
              <div class="flex flex-col gap-1.5">
                <label for="email" class="text-[0.8125rem] font-medium">Email</label>
                <input
                  id="email"
                  ref="emailField"
                  v-model="email"
                  type="email"
                  inputmode="email"
                  name="username"
                  autocomplete="username"
                  autocapitalize="none"
                  spellcheck="false"
                  maxlength="255"
                  placeholder="ad@sirket.com"
                  class="input"
                  :aria-invalid="Boolean(emailError)"
                  :aria-describedby="emailError ? 'email-error' : undefined"
                  @input="emailError = ''" />
                <p v-if="emailError" id="email-error" role="alert" class="text-[0.8125rem] text-red-600">{{ emailError }}</p>
              </div>

              <!-- Opens by pushing what's below down, so the page doesn't jump; closed, it stays out of tabbing and screen readers -->
              <div
                class="grid transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none"
                :class="usesPassword ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
                :inert="!usesPassword">
                <div class="-mx-1 min-h-0 overflow-hidden px-1">
                  <div class="relative flex flex-col gap-1.5 pt-3.5 pb-1">
                    <label for="password" class="text-[0.8125rem] font-medium">Şifre</label>
                    <UiPasswordInput
                      id="password"
                      ref="passwordField"
                      v-model="password"
                      name="password"
                      autocomplete="current-password"
                      :aria-invalid="Boolean(passwordError)"
                      :aria-describedby="passwordError ? 'password-error' : undefined"
                      @input="passwordError = ''" />
                    <p v-if="passwordError" id="password-error" role="alert" class="text-[0.8125rem] text-red-600">{{ passwordError }}</p>
                    <!-- Shown beside the label, but after the field in the page: Tab goes from email straight to the password -->
                    <button type="button" class="absolute top-3.5 right-0 cursor-pointer text-[0.8125rem] font-medium text-black/55 hover:text-black" @click="sendReset">
                      Şifremi unuttum
                    </button>
                  </div>
                </div>
              </div>

              <button type="submit" class="button mt-4 h-11 w-full bg-blue-500 text-[0.9375rem]" :disabled="pending" data-testid="login">
                <span class="btn-label" :class="{ loading: pending }">{{ usesPassword ? "Giriş yap" : "Giriş bağlantısı gönder" }}</span>
                <UiSpinner class="btn-loader size-5" :class="{ loading: pending }" />
              </button>
            </form>

            <div class="mt-4 text-center text-sm font-medium">
              <button type="button" class="cursor-pointer text-black/55 hover:text-black" :disabled="pending" @click="toggleLoginMode">
                {{ usesPassword ? "Giriş bağlantısı ile devam et" : "Şifre ile giriş yap" }}
              </button>
            </div>
          </template>
        </main>

        <small v-if="!isRecovery && !sentKind" class="row-start-3 mt-6 block max-w-80 self-end text-center text-xs text-balance text-black/55">
          Giriş yaparak
          <NuxtLink class="underline decoration-black/20 underline-offset-2 hover:text-black" to="/terms" target="_blank">Kullanım Koşulları</NuxtLink>
          ve
          <NuxtLink class="underline decoration-black/20 underline-offset-2 hover:text-black" to="/privacy" target="_blank">Gizlilik Politikası</NuxtLink>'nı kabul etmiş olursun.
        </small>
      </div>
    </div>
  </UiAuthLayout>
</template>
