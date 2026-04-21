<script setup lang="ts">
const supabase = useSupabaseClient();
const route = useRoute();

useSeoMeta({ title: "Arty" });

type EmailOtpType = "signup" | "invite" | "magiclink" | "recovery" | "email_change" | "email";

onMounted(async () => {
  const tokenHash = route.query.token_hash;
  const tokenType = route.query.type as EmailOtpType | undefined;

  if (typeof tokenHash === "string" && tokenHash && tokenType) {
    await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tokenType });
  } else if (typeof route.query.code === "string" && route.query.code) {
    await supabase.auth.exchangeCodeForSession(route.query.code);
  } else {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    await supabase.auth.setSession({ access_token: hash.get("access_token") ?? "", refresh_token: hash.get("refresh_token") ?? "" });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (tokenType === "recovery") return navigateTo("/login?mode=recovery");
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
