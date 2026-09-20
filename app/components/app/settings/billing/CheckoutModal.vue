<script setup lang="ts">
defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ (e: "update:modelValue", v: boolean): void }>();

const config = useRuntimeConfig();
const { organization, activeUsers, me, refreshOrganization } = useWorkspace();

const billing = ref<"monthly" | "yearly">("yearly");
const checkoutLoading = ref(false);
const step = ref<"plan" | "checkout" | "success">("plan");

const PRICE = { monthly: 8.9, yearly: 6.9 } as const;
const seatCount = computed(() => activeUsers.value.length || 1);
const unitPrice = computed(() => PRICE[billing.value]);
const total = computed(() => (seatCount.value * unitPrice.value).toFixed(2));
const yearlyTotal = computed(() => (seatCount.value * PRICE.yearly * 12).toFixed(2));
const priceId = computed(() => (billing.value === "yearly" ? config.public.paddlePriceYearly : config.public.paddlePriceMonthly));

let _paddleLoaded = false;

const onPaddleEvent = async (ev: any) => {
  if (ev.name !== "checkout.completed") return;
  for (let i = 0; i < 10; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    await refreshOrganization();
    const s = organization.value?.paddle_subscription_status;
    if (s === "active" || s === "trialing") {
      step.value = "success";
      return;
    }
  }
};

const ensurePaddle = () =>
  new Promise<void>((resolve) => {
    const init = () => {
      const P = (window as any).Paddle;
      if (_paddleLoaded) {
        P.Update({ eventCallback: onPaddleEvent });
        resolve();
        return;
      }
      if (config.public.paddleSandbox) P.Environment.set("sandbox");
      P.Initialize({ token: config.public.paddleClientToken, eventCallback: onPaddleEvent });
      _paddleLoaded = true;
      resolve();
    };
    if ((window as any).Paddle) {
      init();
      return;
    }
    const s = document.createElement("script");
    s.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    s.onload = init;
    document.head.appendChild(s);
  });

const close = () => {
  step.value = "plan";
  emit("update:modelValue", false);
};

const startCheckout = async () => {
  checkoutLoading.value = true;
  await ensurePaddle();
  step.value = "checkout";
};

const onStepEntered = () => {
  if (step.value !== "checkout" || !checkoutLoading.value) return;
  (window as any).Paddle.Checkout.open({
    items: [{ priceId: priceId.value, quantity: seatCount.value }],
    customer: { email: me.value?.email },
    customData: { org_id: organization.value?.id },
    settings: {
      displayMode: "inline",
      theme: "light",
      allowLogout: false,
      locale: navigator.language,
      variant: "one-page",
      frameTarget: "checkout-frame",
      frameInitialHeight: 639,
      frameStyle: "width: 100%;",
    },
  });
  checkoutLoading.value = false;
};
</script>

<template>
  <UModal :open="modelValue" fullscreen :dismissible="false" :ui="{ header: 'hidden', body: 'p-0 sm:p-0', footer: 'hidden' }" @update:open="close">
    <template #content>
      <div class="relative flex h-full flex-col bg-white">
        <button
          type="button"
          aria-label="Kapat"
          class="absolute top-4 right-4 z-10 inline-flex size-8 items-center justify-center rounded-lg text-black/35 transition hover:bg-black/5 hover:text-black"
          @click="close">
          <UIcon name="i-akar-icons-cross" class="size-4" />
        </button>

        <Transition name="step" mode="out-in" @after-enter="onStepEntered">
          <!-- Step 1: plan selection -->
          <main v-if="step === 'plan'" key="plan" class="bg-desert-storm-50 flex flex-1 flex-col items-center justify-center px-6 py-12">
            <div class="w-full max-w-sm space-y-6">
              <hgroup class="space-y-1.5 text-center">
                <h1 class="text-2xl font-semibold tracking-tight text-black">Pro'ya Geçin</h1>
                <p class="text-sm text-black/45">{{ seatCount }} kullanıcı için fatura dönemini seçin.</p>
              </hgroup>

              <div role="group" aria-label="Fatura dönemi" class="flex rounded-xl bg-black/6 p-1">
                <button
                  type="button"
                  :aria-pressed="billing === 'yearly'"
                  :class="billing === 'yearly' ? 'bg-white text-black shadow-sm' : 'text-black/40 hover:text-black/65'"
                  class="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none"
                  @click="billing = 'yearly'">
                  Yıllık
                  <span class="rounded-full bg-green-500 px-2 py-0.5 text-[10px] font-semibold text-white">2 ay ücretsiz</span>
                </button>
                <button
                  type="button"
                  :aria-pressed="billing === 'monthly'"
                  :class="billing === 'monthly' ? 'bg-white text-black shadow-sm' : 'text-black/40 hover:text-black/65'"
                  class="flex flex-1 cursor-pointer items-center justify-center rounded-lg py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none"
                  @click="billing = 'monthly'">
                  Aylık
                </button>
              </div>

              <section aria-label="Seçili plan" class="shadow-di rounded-2xl bg-white px-7 py-7">
                <p class="text-5xl font-bold tracking-tight text-black tabular-nums">${{ total }}<span class="text-lg font-normal text-black/35">/ay</span></p>
                <p class="mt-2 text-sm text-black/45">{{ seatCount }} koltuk × ${{ billing === "yearly" ? "6.90" : "8.90" }}</p>
                <p class="mt-1 text-xs text-black/30">
                  {{ billing === "yearly" ? "Yıllık faturalandırılır" : "Her ay yenilenir" }}
                </p>

                <ul class="mt-5 space-y-2 border-t border-black/6 pt-5 text-sm text-black/50">
                  <li class="flex items-center gap-2">
                    <UIcon name="i-heroicons-check-circle-solid" class="size-4 shrink-0 text-black/20" />
                    İstediğiniz zaman iptal
                  </li>
                  <li class="flex items-center gap-2">
                    <UIcon name="i-heroicons-check-circle-solid" class="size-4 shrink-0 text-black/20" />
                    Ödeme sonrası anında erişim
                  </li>
                  <li class="flex items-center gap-2">
                    <UIcon name="i-heroicons-check-circle-solid" class="size-4 shrink-0 text-black/20" />
                    Yeni üye eklenince otomatik güncelleme
                  </li>
                </ul>
              </section>

              <button
                type="button"
                :disabled="checkoutLoading"
                class="flex w-full cursor-pointer items-center justify-center rounded-xl bg-black py-4 text-sm font-semibold text-white transition-all duration-150 hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98] active:bg-neutral-900 disabled:cursor-not-allowed disabled:opacity-40"
                @click="startCheckout">
                <UIcon v-if="checkoutLoading" name="i-heroicons-arrow-path" class="mr-2 size-4 animate-spin" />
                Ödemeye Geç
              </button>

              <p class="flex items-center justify-center gap-2 text-xs text-black/30">
                <span>Güvenli ödeme</span>
                <span aria-hidden="true">·</span>
                <span>İstediğinde iptal</span>
                <span aria-hidden="true">·</span>
                <span>Anında erişim</span>
              </p>
            </div>
          </main>

          <!-- Step 3: success -->
          <main
            v-else-if="step === 'success'"
            key="success"
            role="status"
            aria-live="polite"
            class="bg-desert-storm-50 flex flex-1 flex-col items-center justify-center px-6 py-12">
            <div class="w-full max-w-sm space-y-8 text-center">
              <svg viewBox="0 0 64 64" fill="none" class="mx-auto size-16" aria-hidden="true">
                <circle cx="32" cy="32" r="28" stroke="#22c55e" stroke-width="2.5" class="draw-circle" />
                <path d="M17,32 L27,43 L48,21" stroke="#22c55e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="draw-check" />
              </svg>

              <hgroup class="space-y-1.5">
                <h1 class="text-2xl font-semibold tracking-tight text-black">Pro aktif</h1>
                <p class="text-sm text-black/45">{{ billing === "yearly" ? "Yıllık" : "Aylık" }} · {{ seatCount }} koltuk · ${{ total }}/ay</p>
              </hgroup>

              <div class="h-px bg-black/6" role="separator" />

              <p class="text-sm leading-relaxed text-black/50">Sınırsız talep, dosya ekleri ve mesajlaşma<br />artık ekibiniz için hazır.</p>

              <button
                type="button"
                class="flex w-full cursor-pointer items-center justify-center rounded-xl bg-black py-4 text-sm font-semibold text-white transition-all duration-150 hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-black/40 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98] active:bg-neutral-900"
                @click="close">
                Hemen Başlayın
              </button>
            </div>
          </main>

          <!-- Step 2: inline checkout -->
          <div v-else-if="step === 'checkout'" key="checkout" class="flex flex-1 overflow-hidden">
            <section aria-label="Ödeme formu" class="flex w-130 shrink-0 flex-col overflow-y-auto border-r border-black/6">
              <div class="flex items-center justify-between px-16 pt-16">
                <div class="flex items-center gap-2">
                  <img src="/logo.svg" class="size-9" alt="" aria-hidden="true" />
                  <span class="text-xl font-semibold">Arty</span>
                </div>
                <button type="button" class="flex cursor-pointer items-center gap-1.5 text-sm text-black/35 transition hover:text-black" @click="step = 'plan'">
                  <UIcon name="i-akar-icons-arrow-left" class="size-3.5" />
                  Geri
                </button>
              </div>
              <div class="checkout-frame px-16 pt-10 pb-28" />
            </section>

            <aside aria-label="Sipariş özeti" class="bg-desert-storm-50 hidden flex-1 flex-col items-center justify-center px-8 md:flex">
              <div class="w-full max-w-xl space-y-9">
                <hgroup>
                  <div class="flex items-center gap-2">
                    <span class="font-semibold">Arty Pro</span>
                    <span class="rounded border border-black/12 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-black/40 uppercase">
                      {{ billing === "yearly" ? "Yıllık" : "Aylık" }}
                    </span>
                  </div>
                  <p class="mt-5 text-5xl font-bold tracking-tight tabular-nums">${{ total }}<span class="text-base font-normal text-black/40">/ay</span></p>
                  <p class="mt-1.5 text-sm text-black/40">Tüm fiyatlar USD cinsindendir</p>
                  <p class="mt-5 text-sm leading-relaxed text-black/50">
                    {{ seatCount }} kullanıcınız için Pro Plan.
                    {{ billing === "yearly" ? "Yıllık faturalandırılır." : "Her ay yenilenir." }}
                  </p>
                </hgroup>

                <dl class="divide-y divide-black/6 border-y border-black/6 text-sm">
                  <div class="flex items-center justify-between py-3.5">
                    <dt class="text-black/45">Koltuk başı fiyat</dt>
                    <dd>${{ unitPrice }}/ay</dd>
                  </div>
                  <div class="flex items-center justify-between py-3.5">
                    <dt class="text-black/45">Koltuk sayısı</dt>
                    <dd>{{ seatCount }} kullanıcı</dd>
                  </div>
                  <div class="flex items-center justify-between py-3.5">
                    <dt class="font-semibold">Toplam</dt>
                    <dd class="font-semibold">
                      <template v-if="billing === 'yearly'">${{ yearlyTotal }}/yıl</template>
                      <template v-else>${{ total }}/ay</template>
                    </dd>
                  </div>
                </dl>

                <ul class="space-y-2.5 text-sm text-black/55">
                  <li class="flex items-center gap-2.5">
                    <UIcon name="i-heroicons-check-circle-solid" class="size-4 shrink-0 text-black/25" />
                    İstediğiniz zaman, anında iptal
                  </li>
                  <li class="flex items-center gap-2.5">
                    <UIcon name="i-heroicons-check-circle-solid" class="size-4 shrink-0 text-black/25" />
                    Ödeme sonrası ekibiniz anında erişim kazanır
                  </li>
                  <li class="flex items-center gap-2.5">
                    <UIcon name="i-heroicons-check-circle-solid" class="size-4 shrink-0 text-black/25" />
                    Yeni üye eklenince koltuk sayısı otomatik güncellenir
                  </li>
                </ul>

                <div class="flex items-center gap-3 rounded-xl border border-black/8 px-4 py-3.5">
                  <UIcon name="i-heroicons-lock-closed-solid" class="size-4 shrink-0 text-black/25" />
                  <p class="text-xs leading-relaxed text-black/40">
                    Ödemeniz 256-bit SSL ile şifrelenmektedir. Kart bilgileriniz Arty'de saklanmaz,
                    <strong class="font-medium text-black/55">Paddle</strong> tarafından güvenle işlenir.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </Transition>
      </div>
    </template>
  </UModal>
</template>

<style scoped>
@keyframes draw {
  to {
    stroke-dashoffset: 0;
  }
}
.draw-circle {
  stroke-dasharray: 176;
  stroke-dashoffset: 176;
  animation: draw 0.6s ease-out forwards;
}
.draw-check {
  stroke-dasharray: 46;
  stroke-dashoffset: 46;
  animation: draw 0.4s ease-out 0.5s forwards;
}
</style>
