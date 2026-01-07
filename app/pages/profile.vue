<script setup lang="ts">
const session = useUserSession();

const { data, pending, error, refresh } = await useFetch("/api/auth/me");

async function logout() {
  await $fetch("/api/auth/logout", { method: "POST" });
  await session.clear();
  await navigateTo("/login");
}
</script>

<template>
  <section class="space-y-3">
    <p v-if="pending">Yükleniyor…</p>

    <p v-else-if="error" class="text-red-600">Kullanıcı bilgisi alınamadı.</p>

    <div v-else class="space-y-3">
      <pre class="font-courier-prime">{{ data }}</pre>

      <div class="flex gap-3">
        <button @click="refresh()" class="cursor-pointer bg-red-600 hover:bg-red-500 text-white p-0.5 px-1">Yenile</button>

        <button @click="logout" class="cursor-pointer bg-red-600 hover:bg-red-500 text-white p-0.5 px-1">Çıkış yap</button>
      </div>
    </div>
  </section>
</template>
