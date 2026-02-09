<script setup lang="ts">
const user = useSupabaseUser();
const route = useRoute();
const ws = useWorkspace();
const statusOf = (error: any) => Number(error?.statusCode ?? error?.status ?? error?.response?.status ?? error?.data?.statusCode ?? 0);

watch(
  () => user.value,
  async (u) => {
    if (!u) return;

    if (route.query.mode === "recovery") {
      await navigateTo("/login?mode=recovery");
      return;
    }

    try {
      await ws.ensure();
    } catch (error: any) {
      if (statusOf(error) === 404) {
        await navigateTo("/onboarding");
        return;
      }
      throw error;
    }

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
