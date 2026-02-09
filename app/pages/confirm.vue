<script setup lang="ts">
const user = useSupabaseUser();
const route = useRoute();
const ws = useWorkspace();
const statusOf = (error: any) => Number(error?.statusCode ?? error?.status ?? error?.response?.status ?? error?.data?.statusCode ?? 0);

watchEffect(async () => {
  const u = user.value;
  if (!u) await navigateTo("/login");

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
});
</script>

<template>
  <AuthLayout>
    <div>Giriş yapılıyor...</div>
  </AuthLayout>
</template>
