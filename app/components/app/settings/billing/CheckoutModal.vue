<script setup lang="ts">
const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ (e: "update:modelValue", v: boolean): void }>();

const config = useRuntimeConfig();
const { organization, users, me, refreshOrganization } = useWorkspace();

const billing = ref<"monthly" | "yearly">("yearly");
const loading = ref(false);
const step = ref<"plan" | "checkout">("plan");

const PRICE = { monthly: 8.9, yearly: 6.9 } as const;
const seatCount = computed(() => users.value.length || 1);
const unitPrice = computed(() => PRICE[billing.value]);
const total = computed(() => (seatCount.value * unitPrice.value).toFixed(2));

const yearlyMonthlyTotal = computed(() => (seatCount.value * PRICE.yearly).toFixed(2));
const yearlyTotal = computed(() => (seatCount.value * PRICE.yearly * 12).toFixed(2));
const monthlyTotal = computed(() => (seatCount.value * PRICE.monthly).toFixed(2));
const priceId = computed(() => (billing.value === "yearly" ? config.public.paddlePriceYearly : config.public.paddlePriceMonthly));

let _paddleLoaded = false;

const onPaddleEvent = async (ev: any) => {
  if (ev.name !== "checkout.completed") return;
  await new Promise((r) => setTimeout(r, 1500));
  await refreshOrganization();
  close();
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
      if (config.public.paddleSandbox === "true") P.Environment.set("sandbox");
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
  loading.value = true;
  await ensurePaddle();
  step.value = "checkout";
  await nextTick();
  (window as any).Paddle.Checkout.open({
    items: [{ priceId: priceId.value, quantity: seatCount.value }],
    customer: { email: me.value?.email },
    customData: { org_id: organization.value?.id },
    settings: {
      displayMode: "inline",
      theme: "light",
      allowLogout: false,
      frameTarget: "checkout-frame",
      frameInitialHeight: 450,
      frameStyle: "width: 100%; min-width: 312px; background-color: transparent; border: none;",
    },
  });
  loading.value = false;
};
</script>

<template>
  <UModal :open="modelValue" fullscreen :dismissible="false" :ui="{ header: 'hidden', body: 'p-0 sm:p-0', footer: 'hidden' }" @update:open="close">
    <template #content>
      <div class="relative flex h-full flex-col bg-white">
        <!-- Floating close button -->
        <button
          type="button"
          aria-label="Kapat"
          class="absolute top-4 right-4 z-10 inline-flex size-8 items-center justify-center rounded-lg text-black/35 transition hover:bg-black/5 hover:text-black"
          @click="close">
          <UIcon name="i-akar-icons-cross" class="size-4" />
        </button>

        <!-- Step: plan selection -->
        <main v-if="step === 'plan'" class="flex flex-1 flex-col items-center justify-center px-6 py-16">
          <div class="w-full max-w-md space-y-8">
            <div class="space-y-1.5 text-center">
              <h1 class="text-2xl font-semibold tracking-tight">Pro'ya Geçin</h1>
              <p class="text-sm text-black/40">{{ seatCount }} kullanıcı için fatura dönemini seçin.</p>
            </div>

            <fieldset>
              <legend class="sr-only">Fatura dönemi</legend>
              <div class="grid grid-cols-2 gap-3">
                <label
                  :class="billing === 'yearly' ? 'border-black' : 'border-black/10 hover:border-black/25'"
                  class="relative cursor-pointer rounded-2xl border-2 p-5 transition-colors">
                  <input type="radio" name="billing" value="yearly" v-model="billing" class="sr-only" />
                  <div class="mb-5 flex items-start justify-between gap-2">
                    <span class="text-sm font-semibold">Yıllık</span>
                    <span class="shrink-0 rounded-full bg-black px-2 py-0.5 text-[11px] leading-5 font-medium text-white">2 ay ücretsiz</span>
                  </div>
                  <p class="text-3xl font-bold tracking-tight">${{ yearlyMonthlyTotal }}<span class="text-base font-normal text-black/40">/ay</span></p>
                  <p class="mt-1 text-xs text-black/40">{{ seatCount }} koltuk × $6.90</p>
                  <p class="mt-4 text-xs text-black/30">Yıllık faturalandırılır</p>
                </label>

                <label :class="billing === 'monthly' ? 'border-black' : 'border-black/10 hover:border-black/25'" class="cursor-pointer rounded-2xl border-2 p-5 transition-colors">
                  <input type="radio" name="billing" value="monthly" v-model="billing" class="sr-only" />
                  <div class="mb-5">
                    <span class="text-sm font-semibold">Aylık</span>
                  </div>
                  <p class="text-3xl font-bold tracking-tight">${{ monthlyTotal }}<span class="text-base font-normal text-black/40">/ay</span></p>
                  <p class="mt-1 text-xs text-black/40">{{ seatCount }} koltuk × $8.90</p>
                  <p class="mt-4 text-xs text-black/30">Her ay faturalandırılır</p>
                </label>
              </div>
            </fieldset>

            <div class="space-y-3">
              <div class="flex items-center justify-between rounded-xl bg-black/4 px-4 py-3 text-sm">
                <span class="text-black/50">{{ seatCount }} koltuk × ${{ unitPrice }}/ay</span>
                <span class="font-semibold">${{ total }}/ay</span>
              </div>
              <UButton size="lg" color="neutral" class="w-full justify-center" :loading="loading" @click="startCheckout"> Ödemeye Geç </UButton>
              <p class="text-center text-xs text-black/30">Güvenli ödeme · İstediğinde iptal</p>
            </div>
          </div>
        </main>

        <!-- Step: inline checkout -->
        <div v-else class="flex flex-1 overflow-hidden">
          <!-- Left: branding + Paddle form -->
          <section aria-label="Ödeme formu" class="flex w-130 shrink-0 flex-col overflow-y-auto border-r border-black/6">
            <div class="row-start-1 flex items-center justify-between pt-10 max-lg:col-start-3 sm:px-16 sm:pt-16 lg:col-start-1">
              <div class="flex items-center gap-2">
                <img src="/logo.svg" class="size-9" alt="" aria-hidden="true" />
                <span class="text-xl font-semibold">Arty</span>
              </div>
              <button type="button" class="flex cursor-pointer items-center gap-1.5 text-black/35 transition hover:text-black" @click="step = 'plan'">
                <UIcon name="i-akar-icons-arrow-left" class="size-3.5" />
                Geri
              </button>
            </div>
            <div class="max-lg:line-t pt-7 pb-28 max-lg:col-start-3 max-lg:row-start-3 sm:px-16 sm:pt-10 lg:col-start-1 lg:row-start-2">
              <div class="checkout-frame" />
            </div>
          </section>

          <!-- Right: order summary -->
          <aside aria-label="Sipariş özeti" class="bg-desert-storm-50 hidden flex-1 flex-col items-center justify-center px-8 md:flex">
            <div class="w-full max-w-xl space-y-9">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-sm font-semibold">Arty Pro</span>
                  <span class="rounded border border-black/12 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-black/40 uppercase">
                    {{ billing === "yearly" ? "Yıllık" : "Aylık" }}
                  </span>
                </div>

                <p class="mt-5 text-5xl font-bold tracking-tight">${{ total }}<span class="text-base font-normal text-black/40">/ay</span></p>
                <p class="mt-1.5 text-sm text-black/40">Tüm fiyatlar USD cinsindendir</p>

                <p class="mt-5 text-sm leading-relaxed text-black/50">
                  {{ seatCount }} kullanıcınız için Pro Plan.
                  {{ billing === "yearly" ? "Yıllık faturalandırılır." : "Her ay yenilenir." }}
                </p>
              </div>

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
      </div>
    </template>
  </UModal>
</template>
