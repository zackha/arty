<script setup lang="ts">
const user = useSupabaseUser();
const route = useRoute();
const ws = useWorkspace();
const statusOf = (error: any) => Number(error?.statusCode ?? error?.status ?? error?.response?.status ?? error?.data?.statusCode ?? 0);

watchEffect(async () => {
  if (route.query.mode === "recovery") {
    await navigateTo("/login?mode=recovery");
    return;
  }

  await navigateTo(user.value?.user_metadata?.onboarding_done ? "/" : "/onboarding");
});
</script>

<template>
  <AuthLayout>
    <div>Giriş yapılıyor...</div>
  </AuthLayout>
</template>
