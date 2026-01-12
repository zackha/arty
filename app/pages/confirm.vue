<script setup lang="ts">
const supabase = useSupabaseClient();
const session = useSupabaseSession();
const route = useRoute();

const err = ref<string | null>(null);
const loading = ref(true);

onMounted(async () => {
  const code = typeof route.query.code === "string" ? route.query.code : null;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) err.value = error.message;
  }

  loading.value = false;
});

watch(
  session,
  (s) => {
    if (s) navigateTo("/");
  },
  { immediate: true }
);
</script>

<template>
  <div>
    <h1 class="text-xl font-semibold">Doğrulanıyor...</h1>
    <p class="text-sm opacity-70 mt-1">
      <span v-if="loading">Lütfen bekleyin.</span>
      <span v-else>Yönlendiriliyorsunuz.</span>
    </p>

    <p v-if="err" class="text-sm text-red-600 mt-3">{{ err }}</p>

    <!-- Edge-case için küçük kaçış kapısı -->
    <div class="mt-4 flex gap-3">
      <NuxtLink to="/profile" class="border border-black/15 rounded-xl px-3 py-2 text-sm">Devam et</NuxtLink>
      <NuxtLink to="/login" class="border border-black/15 rounded-xl px-3 py-2 text-sm">Giriş</NuxtLink>
    </div>
  </div>
</template>
