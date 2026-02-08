<!-- app/pages/confirm.vue -->
<script setup lang="ts">
const user = useSupabaseUser();
const redirectInfo = useSupabaseCookieRedirect();
const route = useRoute();

const routeValue = (v: unknown) => {
  if (Array.isArray(v)) return String(v[0] ?? "");
  return typeof v === "string" ? v : "";
};

const callbackType = computed(() => {
  const mode = routeValue(route.query.mode).toLowerCase();
  if (mode === "recovery") return "recovery";

  const type = routeValue(route.query.type).toLowerCase();
  if (type) return type;

  const hash = route.hash.startsWith("#") ? route.hash.slice(1) : route.hash;
  const hashType = new URLSearchParams(hash).get("type")?.toLowerCase();
  return hashType || "";
});

watch(
  () => user.value,
  () => {
    if (!user.value) return;

    if (callbackType.value === "recovery") {
      return navigateTo("/login?mode=recovery");
    }

    return navigateTo(redirectInfo.pluck() || "/");
  },
  { immediate: true },
);
</script>

<template>
  <AuthLayout>
    <div>{{ callbackType === "recovery" ? "Şifre sıfırlama doğrulanıyor..." : "Doğrulanıyor..." }}</div>
  </AuthLayout>
</template>
