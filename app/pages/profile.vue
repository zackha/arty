<script setup lang="ts">
const supabase = useSupabaseClient();

const me = ref<any>(null);
const err = ref("");
const loading = ref(true);

onMounted(async () => {
  try {
    me.value = await $fetch("/api/me");
  } catch (e: any) {
    err.value = e?.data?.statusMessage || e?.message || "Bir hata oluştu";
  } finally {
    loading.value = false;
  }
});

const signOut = async () => {
  await supabase.auth.signOut();
  navigateTo("/");
};
</script>

<template>
  <div class="min-h-screen p-6">
    <div class="max-w-2xl mx-auto border border-black/10 rounded-2xl p-6 flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-semibold">Uygulama</h1>
        <button class="border border-black/15 rounded-xl px-3 py-2" @click="signOut">Çıkış</button>
      </div>

      <p v-if="loading" class="text-sm opacity-70">Yükleniyor...</p>
      <p v-else-if="err" class="text-sm text-red-600">{{ err }}</p>

      <div v-else class="text-sm">
        <p><b>Ad Soyad:</b> {{ me.first_name }} {{ me.last_name }}</p>
        <p><b>Email:</b> {{ me.email }}</p>
        <p><b>Rol:</b> {{ me.role }}</p>
        <p><b>Şirket:</b> {{ me.organization?.name }}</p>
      </div>
    </div>
  </div>
</template>
