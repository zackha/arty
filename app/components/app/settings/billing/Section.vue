<script setup lang="ts">
const config = useRuntimeConfig();
const { organization, users, refreshOrganization } = useWorkspace();

const billing = ref<"monthly" | "yearly">("yearly");
const portalLoading = ref(false);
const checkoutLoading = ref(false);

const PRICE = { monthly: 8.9, yearly: 6.9 } as const;

const seatCount = computed(() => users.value.length || 1);
const unitPrice = computed(() => PRICE[billing.value]);
const total = computed(() => (seatCount.value * unitPrice.value).toFixed(2));

const isActive = computed(() => organization.value?.paddle_subscription_status === "active" || organization.value?.paddle_subscription_status === "trialing");

const nextBilledAt = computed(() => {
  const raw = organization.value?.paddle_next_billed_at;
  if (!raw) return null;
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(raw));
});

const monthlyTotal = computed(() => {
  const seats = organization.value?.paddle_seats ?? 0;
  const price = organization.value?.paddle_plan === "yearly" ? PRICE.yearly : PRICE.monthly;
  return (seats * price).toFixed(2);
});

const priceId = computed(() => (billing.value === "yearly" ? config.public.paddlePriceYearly : config.public.paddlePriceMonthly));

let paddleInitialized = false;

const initPaddle = () => {
  const P = (window as any).Paddle;
  if (!P || paddleInitialized) return;
  if (config.public.paddleSandbox === "true") P.Environment.set("sandbox");
  P.Initialize({
    token: config.public.paddleClientToken,
    eventCallback: (ev: any) => {
      if (ev.name === "checkout.completed") {
        setTimeout(() => refreshOrganization(), 1500);
      }
    },
  });
  paddleInitialized = true;
};

onMounted(() => {
  if ((window as any).Paddle) {
    initPaddle();
    return;
  }
  const script = document.createElement("script");
  script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
  script.onload = initPaddle;
  document.head.appendChild(script);
});

const openCheckout = () => {
  const P = (window as any).Paddle;
  if (!P || !priceId.value) return;
  checkoutLoading.value = true;
  P.Checkout.open({
    items: [{ priceId: priceId.value, quantity: seatCount.value }],
    customer: { email: useWorkspace().me.value?.email },
    customData: { org_id: organization.value?.id },
    settings: { allowLogout: false },
  });
  checkoutLoading.value = false;
};

const openPortal = async () => {
  portalLoading.value = true;
  try {
    const { update_payment_method } = await $fetch<{ update_payment_method: string | null; cancel: string | null }>("/api/billing/portal", { method: "POST" });
    if (update_payment_method) window.open(update_payment_method, "_blank", "noopener,noreferrer");
  } finally {
    portalLoading.value = false;
  }
};
</script>

<template>
  <section class="space-y-6">
    <header>
      <h2 class="text-base font-semibold">Faturalama</h2>
      <p class="mt-0.5 text-sm text-black/45">Aboneliğinizi buradan yönetin.</p>
    </header>

    <!-- Active subscription -->
    <template v-if="isActive">
      <div class="space-y-4 rounded-2xl border border-black/8 bg-white p-5">
        <div class="flex items-start justify-between">
          <div>
            <p class="font-medium">Pro Plan · {{ organization?.paddle_plan === "yearly" ? "Yıllık" : "Aylık" }}</p>
            <p class="mt-0.5 text-sm text-black/45">{{ organization?.paddle_seats }} koltuk</p>
          </div>
          <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
            <span class="size-1.5 rounded-full bg-emerald-500" />
            Aktif
          </span>
        </div>

        <div class="flex items-center justify-between border-t border-black/6 pt-4">
          <div class="text-sm text-black/45">
            <span v-if="nextBilledAt">Sonraki fatura {{ nextBilledAt }}</span>
            <span class="ml-2 font-medium text-black">₺{{ monthlyTotal }}/ay</span>
          </div>
          <UButton variant="ghost" size="sm" trailing-icon="i-akar-icons-arrow-up-right" :loading="portalLoading" @click="openPortal"> Ödeme yönetimi </UButton>
        </div>
      </div>
    </template>

    <!-- Not subscribed -->
    <template v-else>
      <div class="space-y-5 rounded-2xl border border-black/8 bg-white p-5">
        <!-- Billing toggle -->
        <div class="inline-flex rounded-full border border-black/10 p-1">
          <button
            type="button"
            :class="billing === 'yearly' ? 'bg-black text-white' : 'text-black/50 hover:text-black'"
            class="rounded-full px-4 py-1.5 text-sm font-medium transition-all"
            @click="billing = 'yearly'">
            Yıllık
            <span :class="billing === 'yearly' ? 'bg-white/15 text-white' : 'bg-black/6 text-black/45'" class="ml-1.5 rounded-full px-2 py-0.5 text-xs transition-colors">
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

        <!-- Price preview -->
        <div class="space-y-1">
          <p class="font-medium">Pro Plan</p>
          <p class="text-sm text-black/45">
            {{ seatCount }} kullanıcı × ₺{{ unitPrice }}/ay
            <span class="font-medium text-black"> = ₺{{ total }}/ay</span>
          </p>
        </div>

        <!-- CTA -->
        <UButton size="md" color="neutral" class="w-full justify-center" :loading="checkoutLoading" @click="openCheckout"> Şimdi Abone Ol </UButton>

        <p class="text-center text-xs text-black/35">Güvenli ödeme · İstediğinde iptal</p>
      </div>
    </template>
  </section>
</template>
