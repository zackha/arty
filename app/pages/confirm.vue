<script setup lang="ts">
const supabase = useSupabaseClient();
const route = useRoute();

useSeoMeta({ title: "Arty" });

onMounted(async () => {
  let user = null;

  const hash = new URLSearchParams(window.location.hash.slice(1));
  const accessToken = hash.get("access_token");
  const refreshToken = hash.get("refresh_token");

  if (accessToken && refreshToken) {
    const { data } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
    user = data.user ?? null;
  } else if (typeof route.query.code === "string" && route.query.code) {
    const { data } = await supabase.auth.exchangeCodeForSession(route.query.code);
    user = data.user ?? null;
  }

  const isRecovery = String(route.query.mode || "").toLowerCase() === "recovery";
  if (isRecovery) return navigateTo("/login?mode=recovery");
  if (!user) return navigateTo("/login");
  return navigateTo(user.user_metadata?.onboarding_done ? "/" : "/onboarding");
});
</script>

<template>
  <UiAuthLayout>
    <section class="mx-auto flex w-full max-w-sm flex-col items-center space-y-6 text-center" data-reveal>
      <UiSpinner class="size-5 text-black/40" />

      <div class="space-y-2">
        <h1 class="font-semibold">Doğrulanıyor…</h1>
        <p class="text-black/55">Kısa bir süre içinde yönlendirileceksin.</p>
      </div>
    </section>
  </UiAuthLayout>
</template>
