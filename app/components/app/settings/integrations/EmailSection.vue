<script setup lang="ts">
// E-posta ile talep: mail forwarded to the organization's address becomes a ticket. A manager turns it on (an address is
// made), off (the address stops working) or swaps the address; everyone sees the address to forward to.
const { organization, me } = useWorkspace();
const { confirm } = useConfirm();
const { inboundMailDomain } = useRuntimeConfig().public;

const busy = ref(false);
const copied = ref(false);

const isManager = computed(() => me.value?.role === "manager");
const token = computed(() => organization.value?.inbound_email_token ?? null);
const address = computed(() => (token.value ? `${token.value}@${inboundMailDomain}` : null));

const setToken = (next: string | null) => {
  if (organization.value) organization.value = { ...organization.value, inbound_email_token: next };
};

const request = async (method: "POST" | "DELETE") => {
  busy.value = true;
  await $fetch<{ token: string }>("/api/org/inbound-token", { method })
    .then((result) => setToken(method === "POST" ? result.token : null))
    .catch(pushError)
    .finally(() => (busy.value = false));
};

const toggle = async (on: boolean) => {
  if (on) return request("POST");
  const confirmed = await confirm({
    title: "E-posta ile talep kapatılsın mı?",
    description: "Bu adrese iletilen e-postalar artık talep olarak açılmaz.",
    confirmText: "Kapat",
    tone: "danger",
  });
  if (confirmed) await request("DELETE");
};

const regenerate = async () => {
  const confirmed = await confirm({
    title: "Yeni adres oluşturulsun mu?",
    description: "Eski adrese iletilen e-postalar artık talep olarak açılmaz. Gmail'deki yönlendirmeyi de güncellemen gerekir.",
    confirmText: "Oluştur",
  });
  if (confirmed) await request("POST");
};

const copy = async () => {
  if (!address.value) return;
  await navigator.clipboard.writeText(address.value);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
};
</script>

<template>
  <AppSettingsSharedPane>
    <AppSettingsSharedSummary title="E-posta ile talep" description="Bu adrese iletilen e-postalar otomatik olarak talep olur." />

    <AppSettingsSharedGroup :footer="address ? 'Gmail\'de bu adresi yönlendirme olarak ekledikten sonra doğrulama e-postası talepler arasında görünür.' : undefined">
      <AppSettingsSharedRow v-if="isManager" label="E-posta ile talep oluştur">
        <AppSettingsSharedSwitch label="E-posta ile talep oluştur" :model-value="Boolean(token)" :disabled="busy" @update:model-value="toggle" />
      </AppSettingsSharedRow>

      <AppSettingsSharedRow v-if="address" label="Adres">
        <span class="truncate font-mono text-[0.8125rem] text-black/85 select-all">{{ address }}</span>
        <button type="button" class="push-button" @click="copy">
          <UiSystemIcon v-if="copied" name="checkmark" weight="bold" class="size-2.5" />
          {{ copied ? "Kopyalandı" : "Kopyala" }}
        </button>
      </AppSettingsSharedRow>
      <AppSettingsSharedRow v-else-if="!isManager" label="Durum">
        <span class="text-black/50">Yöneticin henüz açmadı</span>
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>

    <AppSettingsSharedActions v-if="isManager && address">
      <button type="button" class="push-button" :disabled="busy" @click="regenerate">Yeni adres oluştur…</button>
    </AppSettingsSharedActions>
  </AppSettingsSharedPane>
</template>
