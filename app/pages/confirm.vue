<!-- app/pages/confirm.vue -->
<script setup lang="ts">
const user = useSupabaseUser();
const redirectInfo = useSupabaseCookieRedirect();

watch(
  user,
  () => {
    if (!user.value) return;
    return navigateTo(redirectInfo.pluck() || "/");
  },
  { immediate: true },
);
</script>

<template>
  <div>Doğrulanıyor...</div>
</template>
