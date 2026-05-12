<script setup lang="ts">
const { organization } = useWorkspace();

const checkoutOpen = ref(false);
const portalLoading = ref(false);

const PRICE = { monthly: 8.9, yearly: 6.9 } as const;

const isActive = computed(
  () =>
    organization.value?.paddle_subscription_status === "active" ||
    organization.value?.paddle_subscription_status === "trialing",
);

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
            <span class="ml-2 font-medium text-black">${{ monthlyTotal }}/ay</span>
          </div>
          <UButton variant="ghost" size="sm" trailing-icon="i-akar-icons-arrow-up-right" :loading="portalLoading" @click="openPortal">
            Ödeme yönetimi
          </UButton>
        </div>
      </div>
    </template>

    <!-- Not subscribed -->
    <template v-else>
      <div class="rounded-2xl border border-black/8 bg-white p-5">
        <p class="text-sm text-black/45">Henüz aktif bir aboneliğiniz yok.</p>
        <UButton class="mt-4" color="neutral" @click="checkoutOpen = true">Abone Ol</UButton>
      </div>
    </template>

    <AppSettingsBillingCheckoutModal v-model="checkoutOpen" />
  </section>
</template>
