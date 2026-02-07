<!-- app/pages/confirm.vue -->
<script setup lang="ts">
const user = useSupabaseUser();

watchEffect(() => {
  if (user.value) navigateTo("/onboarding");
});
</script>

<template>
  <div>Doğrulanıyor...</div>
</template>
