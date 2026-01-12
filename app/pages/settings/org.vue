<script setup lang="ts">
const data = ref<any>(null);
const err = ref("");
const loading = ref(true);

onMounted(async () => {
  try {
    data.value = await $fetch("/api/org/overview");
  } catch (e: any) {
    err.value = e?.data?.statusMessage || e?.message || "Bir hata oluştu";
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="min-h-screen p-6">
    <div class="max-w-2xl mx-auto border border-black/10 rounded-2xl p-6 flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-semibold">Organizasyon</h1>
        <NuxtLink to="/app" class="text-sm underline opacity-80">Geri</NuxtLink>
      </div>

      <p v-if="loading" class="text-sm opacity-70">Yükleniyor...</p>
      <p v-else-if="err" class="text-sm text-red-600">{{ err }}</p>

      <template v-else>
        <div class="border border-black/10 rounded-xl p-4">
          <p class="text-sm opacity-70">Şirket</p>
          <p class="font-medium">{{ data.organization.name }}</p>
          <p class="text-xs opacity-60 mt-1">{{ new Date(data.organization.created_at).toLocaleString() }}</p>
        </div>

        <div class="flex items-center justify-between">
          <h2 class="font-semibold">Kullanıcılar ({{ data.users.length }})</h2>
        </div>

        <div class="border border-black/10 rounded-xl overflow-hidden">
          <div v-for="u in data.users" :key="u.auth_user_id" class="p-4 border-b border-black/10 last:border-b-0">
            <div class="flex items-center justify-between">
              <p class="font-medium">{{ u.first_name }} {{ u.last_name }}</p>
              <p class="text-xs opacity-70">{{ u.role }}</p>
            </div>
            <p class="text-sm opacity-70">{{ u.email }}</p>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
