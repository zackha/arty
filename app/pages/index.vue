<script setup lang="ts">
const user = useSupabaseUser();
</script>

<template>
  <LandingSection v-if="!user || !user?.user_metadata?.onboarding_done" />
  <AppLayout v-else>
    <TicketWorkspace />
  </AppLayout>
</template>
