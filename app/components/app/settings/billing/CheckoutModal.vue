<script setup lang="ts">
const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ (e: "update:modelValue", v: boolean): void }>();

const config = useRuntimeConfig();
const { organization, users, me, refreshOrganization } = useWorkspace();

const billing = ref<"monthly" | "yearly">("yearly");
const loading = ref(false);

const PRICE = { monthly: 8.9, yearly: 6.9 } as const;
const seatCount = computed(() => users.value.length || 1);
const unitPrice = computed(() => PRICE[billing.value]);
const total = computed(() => (seatCount.value * unitPrice.value).toFixed(2));
const priceId = computed(() => (billing.value === "yearly" ? config.public.paddlePriceYearly : config.public.paddlePriceMonthly));

let _paddleLoaded = false;

const onPaddleEvent = async (ev: any) => {
  if (ev.name !== "checkout.completed") return;
  await new Promise((r) => setTimeout(r, 1500));
  await refreshOrganization();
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
    if ((window as any).Paddle) { init(); return; }
    const s = document.createElement("script");
    s.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    s.onload = init;
    document.head.appendChild(s);
  });

const close = () => emit("update:modelValue", false);

const startCheckout = async () => {
  loading.value = true;
  await ensurePaddle();
  close();
  (window as any).Paddle.Checkout.open({
    items: [{ priceId: priceId.value, quantity: seatCount.value }],
    customer: { email: me.value?.email },
    customData: { org_id: organization.value?.id },
    settings: { allowLogout: false, theme: "light" },
  });
  loading.value = false;
};
</script>

<template>
  <UModal
    :open="modelValue"
    fullscreen
    :dismissible="false"
    :ui="{ header: 'hidden', body: 'p-0 sm:p-0', footer: 'hidden' }"
    @update:open="close">
    <template #content>
      <div class="flex h-full flex-col">
        <!-- Header -->
        <div class="relative flex h-14 shrink-0 items-center justify-between border-b border-black/6 px-4">
          <span />
          <p class="absolute left-1/2 -translate-x-1/2 text-sm font-semibold">Planınızı Seçin</p>
          <button
            type="button"
            class="inline-flex size-8 items-center justify-center rounded-lg text-black/50 transition hover:bg-black/5 hover:text-black"
            @click="close">
            <UIcon name="i-akar-icons-cross" class="size-4" />
          </button>
        </div>

        <!-- Plan selection -->
        <div class="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-12">
          <div class="inline-flex rounded-full border border-black/10 p-1">
            <button
              type="button"
              :class="billing === 'yearly' ? 'bg-black text-white' : 'text-black/50 hover:text-black'"
              class="rounded-full px-4 py-1.5 text-sm font-medium transition-all"
              @click="billing = 'yearly'">
              Yıllık
              <span
                :class="billing === 'yearly' ? 'bg-white/15 text-white' : 'bg-black/6 text-black/45'"
                class="ml-1.5 rounded-full px-2 py-0.5 text-xs transition-colors">
                2 ay ücretsiz
              </span>
            </button>
            <button
              type="button"
              :class="billing === 'monthly' ? 'bg-black text-white' : 'text-black/50 hover:text-black'"
              class="rounded-full px-4 py-1.5 text-sm font-medium transition-all"
              @click="billing = 'monthly'">
              Aylık
            </button>
          </div>

          <div class="w-full max-w-sm space-y-5 rounded-2xl border border-black/8 bg-white p-6 shadow-sm">
            <div class="space-y-1">
              <p class="text-lg font-semibold">Pro Plan</p>
              <p class="text-sm text-black/45">
                {{ seatCount }} kullanıcı × ${{ unitPrice }}/ay
                <span class="font-medium text-black"> = ${{ total }}/ay</span>
              </p>
            </div>
            <UButton size="md" color="neutral" class="w-full justify-center" :loading="loading" @click="startCheckout">
              Devam Et
            </UButton>
          </div>

          <p class="text-xs text-black/35">Güvenli ödeme · İstediğinde iptal</p>
        </div>
      </div>
    </template>
  </UModal>
</template>
