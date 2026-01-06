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
  <main>
    <h1>Profile</h1>

    <section>
      <p v-if="pending">Yükleniyor…</p>
      <p v-else-if="error" style="color: #ff6b6b">Kullanıcı bilgisi alınamadı.</p>

      <div v-else>
        <div><b>ID:</b> {{ data?.user }}</div>

        <div>
          <button @click="refresh()">Yenile</button>

          <button @click="logout">Logout</button>
        </div>
      </div>
    </section>
  </main>
</template>
