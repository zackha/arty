<script setup lang="ts">
const loading = ref(true);
const err = ref("");
const org = ref<any>(null);
const users = ref<any[]>([]);

const load = async () => {
  loading.value = true;
  err.value = "";
  try {
    const data: any = await $fetch("/api/org/overview");
    org.value = data.organization;
    users.value = data.users;
  } catch (e: any) {
    err.value = e?.data?.statusMessage || e?.message || "Bir hata oluştu";
  } finally {
    loading.value = false;
  }
};

onMounted(load);

const removeUser = async (authUserId: string) => {
  if (!confirm("Bu kullanıcı silinsin mi?")) return;
  try {
    await $fetch("/api/org/users/delete", { method: "DELETE", body: { authUserId } });
    await load();
  } catch (e: any) {
    alert(e?.data?.statusMessage || e?.message || "Silme hatası");
  }
};
</script>

<template>
  <div class="min-h-screen p-6">
    <div class="max-w-2xl mx-auto border border-black/10 rounded-2xl p-6 flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-semibold">Kullanıcılar</h1>
        <NuxtLink to="/app" class="text-sm underline opacity-80">Geri</NuxtLink>
      </div>

      <p v-if="loading" class="text-sm opacity-70">Yükleniyor...</p>
      <p v-else-if="err" class="text-sm text-red-600">{{ err }}</p>

      <div v-else class="border border-black/10 rounded-xl overflow-hidden">
        <div v-for="u in users" :key="u.auth_user_id" class="p-4 border-b border-black/10 last:border-b-0 flex items-start justify-between gap-3">
          <div>
            <p class="font-medium">{{ u.first_name }} {{ u.last_name }}</p>
            <p class="text-sm opacity-70">{{ u.email }}</p>
            <p class="text-xs opacity-60">{{ u.role }}</p>
          </div>

          <div class="flex gap-2">
            <NuxtLink :to="`/app/user-edit/${u.auth_user_id}`" class="border border-black/15 rounded-xl px-3 py-2 text-sm"> Düzenle </NuxtLink>

            <button class="border border-black/15 rounded-xl px-3 py-2 text-sm" @click="removeUser(u.auth_user_id)">Sil</button>
          </div>
        </div>
      </div>

      <NuxtLink to="/app/users-create" class="border border-black rounded-xl px-3 py-2 text-sm text-center"> Yeni kullanıcı ekle </NuxtLink>
    </div>
  </div>
</template>
