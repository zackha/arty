<script setup lang="ts">
const user = useSupabaseUser();

const showApp = computed(() => !!user.value && !!user.value.user_metadata?.onboarding_done);
</script>

<template>
  <LandingSection v-if="!showApp" />
  <AppLayout v-else>
    <TicketWorkspace />
  </AppLayout>
</template>
