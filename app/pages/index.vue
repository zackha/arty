<script setup lang="ts">
const user = useSupabaseUser();
</script>

<template>
  <LandingSection v-if="!user" />
  <AppLayout v-else>
    <TicketWorkspace />
  </AppLayout>
</template>
