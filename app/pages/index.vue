<script setup lang="ts">
const { isAuthenticated } = useAuth();
const { me } = useWorkspace();
</script>

<template>
  <LandingSection v-if="!isAuthenticated || !me" />
  <AppLayout v-else>
    <TicketWorkspace />
  </AppLayout>
</template>
