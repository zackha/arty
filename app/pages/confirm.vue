<!-- app/pages/confirm.vue -->
<script setup lang="ts">
const user = useSupabaseUser();

watchEffect(() => {
  if (user.value) navigateTo("/");
});
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-6">
    <div class="w-full max-w-md border border-black/10 rounded-2xl p-6">
      <h1 class="text-xl font-semibold">Doğrulanıyor...</h1>
      <p class="text-sm opacity-70 mt-1">Birazdan yönlendirileceksin.</p>
    </div>
  </div>
</template>
