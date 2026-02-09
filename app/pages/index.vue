<script setup lang="ts">
const { user, isAuthenticated, resolvePostAuthRoute } = useAuth();

watchEffect(async () => {
  const uid = user.value?.sub ?? null;
  if (!uid) return;

  const next = await resolvePostAuthRoute();
  if (next !== "/") {
    await navigateTo(next);
  }
});
</script>

<template>
  <LandingSection v-if="!isAuthenticated" />
  <AppLayout v-else>
    <TicketWorkspace />
  </AppLayout>
</template>
