<script setup lang="ts">
const { organization, me } = useWorkspace();

const isManager = computed(() => me.value?.role === "manager");
const token = computed(() => organization.value?.inbound_email_token ?? null);
const { inboundMailDomain } = useRuntimeConfig().public;
const address = computed(() => (token.value ? `${token.value}@${inboundMailDomain}` : null));

const loading = ref(false);
const copied = ref(false);

const copy = async () => {
  if (!address.value) return;
  await navigator.clipboard.writeText(address.value);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
};

const generate = async () => {
  loading.value = true;
  await $fetch<{ token: string }>("/api/org/inbound-token", { method: "POST" })
    .then(({ token: t }) => {
      if (organization.value) organization.value = { ...organization.value, inbound_email_token: t };
    })
    .catch((e: any) => push.error(e?.data?.statusMessage || "Bir hata oluştu."))
    .finally(() => (loading.value = false));
};

const revoke = async () => {
  loading.value = true;
  await $fetch("/api/org/inbound-token", { method: "DELETE" })
    .then(() => {
      if (organization.value) organization.value = { ...organization.value, inbound_email_token: null };
    })
    .catch((e: any) => push.error(e?.data?.statusMessage || "Bir hata oluştu."))
    .finally(() => (loading.value = false));
};
</script>

<template>
  <section class="space-y-6">
    <header>
      <p class="text-base font-medium">Entegrasyonlar</p>
    </header>

    <div class="space-y-3">
      <p class="text-xs font-medium tracking-wide text-black/40 uppercase">E-posta ile talep oluştur</p>

      <div class="space-y-3 rounded-lg border border-black/15 p-3">
        <div>
          <p class="text-sm font-medium">E-posta → Talep</p>
          <p class="text-xs text-black/40">Bu adrese iletilen e-postalar otomatik olarak talep oluşturur.</p>
        </div>

        <template v-if="address">
          <div class="flex items-center gap-2 rounded-md bg-black/5 px-3 py-2">
            <span class="flex-1 truncate font-mono text-xs">{{ address }}</span>
            <button type="button" class="shrink-0 text-xs text-black/50 transition hover:text-black" @click="copy">
              {{ copied ? "Kopyalandı" : "Kopyala" }}
            </button>
          </div>

          <p class="text-xs text-black/40">Gmail'de bu adresi forwarding olarak ekledikten sonra, doğrulama e-postası talepler arasında görünecektir.</p>

          <div v-if="isManager" class="flex gap-2">
            <button type="button" class="button px-3" :disabled="loading" @click="generate">
              <span class="btn-label" :class="{ loading }">Yenile</span>
              <UiSpinner class="btn-loader size-4" :class="{ loading }" />
            </button>
            <button type="button" class="button px-3 text-red-600 hover:bg-red-500/10" :disabled="loading" @click="revoke">
              <span class="btn-label" :class="{ loading }">Devre dışı bırak</span>
              <UiSpinner class="btn-loader size-4" :class="{ loading }" />
            </button>
          </div>
        </template>

        <template v-else-if="isManager">
          <button type="button" class="button bg-blue-500 px-3.5" :disabled="loading" @click="generate">
            <span class="btn-label" :class="{ loading }">Aktif et</span>
            <UiSpinner class="btn-loader size-4" :class="{ loading }" />
          </button>
        </template>

        <template v-else>
          <p class="text-xs text-black/40">Yöneticiniz tarafından aktifleştirilmemiş.</p>
        </template>
      </div>
    </div>
  </section>
</template>
