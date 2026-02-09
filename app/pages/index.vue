<script setup lang="ts">
const user = useSupabaseUser();
const { me, ensure } = useWorkspace();
await ensure();
</script>

<template>
  <LandingSection v-if="!user || !me" />
  <AppLayout v-else>
    <TicketWorkspace />
  </AppLayout>
</template>
