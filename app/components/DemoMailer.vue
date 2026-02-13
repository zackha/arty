<script setup lang="ts">
const loading = ref(false);
const response = ref<string | null>(null);

const sendDemoMail = async () => {
  loading.value = true;
  const res = await $fetch("/api/demo-mail", { method: "POST" });
  response.value = !!res.error ? "Mail gönderilemedi ❌" : "Mail gönderildi ✅";
  loading.value = false;
};
</script>

<template>
  <div class="space-y-2">
    <button type="button" :disabled="loading" @click="sendDemoMail" class="rounded-lg bg-black px-3 py-2 text-sm text-white disabled:opacity-60">
      {{ loading ? "Gönderiliyor..." : "Demo Mail Gönder" }}
    </button>

    <p v-if="response" class="text-sm text-zinc-700">{{ response }}</p>
  </div>
</template>
