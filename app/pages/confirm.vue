<script setup lang="ts">
const route = useRoute();
const { handleConfirmRoute } = useAuth();

watchEffect(async () => {
  await handleConfirmRoute(route.query.mode);
});
</script>

<template>
  <AuthLayout>
    <div>Giriş yapılıyor...</div>
  </AuthLayout>
</template>
