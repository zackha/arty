<script setup lang="ts">
const user = useSupabaseUser();
const route = useRoute();
const ws = useWorkspace();

watch(
  () => user.value,
  async (u) => {
    if (!u) return;

    if (route.query.mode === "recovery") {
      await navigateTo("/login?mode=recovery");
      return;
    }

    await ws.ensure();
    await navigateTo(ws.me.value ? "/" : "/onboarding");
  },
  { immediate: true },
);
</script>

<template>
  <AuthLayout>
    <div>Doğrulanıyor...</div>
  </AuthLayout>
</template>
