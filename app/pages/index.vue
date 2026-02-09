<script setup lang="ts">
const user = useSupabaseUser();
const { me } = useWorkspace();

console.log("User:", user.value);
console.log("Workspace Me:", me.value);
</script>

<template>
  <LandingSection v-if="!user || !me" />
  <AppLayout v-else>
    <TicketWorkspace />
  </AppLayout>
</template>
