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
      <pre class="border p-2">{{ data }}</pre>

      <div class="flex gap-3">
        <button @click="refresh()" class="border border-zinc-900 px-3 py-1">Yenile</button>

        <button @click="logout" class="border border-zinc-900 px-3 py-1">Logout</button>
      </div>
    </div>
  </section>
</template>
