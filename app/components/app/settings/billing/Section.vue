<script setup lang="ts">
// The organization's plan. On Pro: the subscription as Paddle reports it, and Paddle's own page for the payment method
// and invoices. On Free: how far the free plan goes, what Pro adds, and the checkout.
const { organization, activeUsers, subscribed } = useWorkspace();

const PRO_FEATURES = [
  "Ücretsiz plandaki tüm özellikler",
  "Sınırsız talep oluştur",
  "Ekibinle mesajlaş, grup mesajları oluştur",
  "Sınırsız dosya ekleri",
  "Öncelikli destek",
  "Yeni özelliklere erken erişim",
];

const checkoutOpen = ref(false);
const portalLoading = ref(false);

const yearly = computed(() => organization.value?.paddle_plan === "yearly");

const nextBilledAt = computed(() => {
  const raw = organization.value?.paddle_next_billed_at;
  return raw ? new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(raw)) : null;
});

const monthlyTotal = computed(() => formatUsd((organization.value?.paddle_seats ?? 0) * (yearly.value ? PLAN_PRICE.yearly : PLAN_PRICE.monthly)));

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
  <AppSettingsSharedPane>
    <template v-if="subscribed">
      <AppSettingsSharedSummary title="Arty Pro" :description="`${yearly ? 'Yıllık' : 'Aylık'} plan · ${organization?.paddle_seats} koltuk`" />

      <AppSettingsSharedGroup>
        <AppSettingsSharedRow label="Plan">
          <span class="text-black/50">Pro · {{ yearly ? "Yıllık" : "Aylık" }}</span>
          <span class="rounded-full bg-emerald-500/12 px-1.75 text-[0.6875rem]/4.5 font-semibold text-emerald-700">Aktif</span>
        </AppSettingsSharedRow>
        <AppSettingsSharedRow label="Koltuk">
          <span class="text-black/50">{{ organization?.paddle_seats }} · {{ activeUsers.length }} kullanılıyor</span>
        </AppSettingsSharedRow>
        <AppSettingsSharedRow v-if="nextBilledAt" label="Sonraki ödeme">
          <span class="text-black/50">{{ nextBilledAt }}</span>
        </AppSettingsSharedRow>
        <AppSettingsSharedRow label="Aylık tutar">
          <span class="text-black/50">{{ monthlyTotal }}</span>
        </AppSettingsSharedRow>
      </AppSettingsSharedGroup>

      <AppSettingsSharedActions>
        <button type="button" class="push-button" :disabled="portalLoading" @click="openPortal">
          Ödeme yöntemi ve faturalar
          <UiSystemIcon name="arrow.up.right" weight="medium" class="size-2.5" />
        </button>
      </AppSettingsSharedActions>
    </template>

    <template v-else>
      <AppSettingsSharedSummary title="Arty Free" description="5 kullanıcıya kadar ücretsiz." />

      <AppSettingsSharedGroup>
        <AppSettingsSharedRow label="Kullanıcı">
          <span class="text-black/50">{{ activeUsers.length }}</span>
        </AppSettingsSharedRow>
      </AppSettingsSharedGroup>

      <AppSettingsSharedGroup title="Arty Pro" :description="`${formatUsd(PLAN_PRICE.yearly)}'dan başlayan fiyatlarla, kullanıcı/ay`">
        <AppSettingsSharedRow v-for="feature in PRO_FEATURES" :key="feature" :label="feature" size="compact">
          <template #icon>
            <UiSystemIcon name="checkmark" weight="bold" class="size-3 shrink-0 text-blue-500" />
          </template>
        </AppSettingsSharedRow>
      </AppSettingsSharedGroup>

      <AppSettingsSharedActions>
        <button type="button" class="push-button push-button-default" @click="checkoutOpen = true">Pro'ya geç…</button>
      </AppSettingsSharedActions>
    </template>

    <AppSettingsBillingCheckoutModal v-model="checkoutOpen" />
  </AppSettingsSharedPane>
</template>
