<script setup lang="ts">
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const route = useRoute();

useSeoMeta({ title: "Arty" });

type EmailOtpType = "signup" | "invite" | "magiclink" | "recovery" | "email_change" | "email";

async function verifySession() {
  const tokenHash = route.query.token_hash;
  const tokenType = route.query.type as EmailOtpType | undefined;

  if (typeof tokenHash === "string" && tokenType) {
    await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tokenType });
    return tokenType;
  }

  if (typeof route.query.code === "string") {
    await supabase.auth.exchangeCodeForSession(route.query.code);
    return;
  }

  const hash = new URLSearchParams(window.location.hash.slice(1));
  await supabase.auth.setSession({
    access_token: hash.get("access_token") ?? "",
    refresh_token: hash.get("refresh_token") ?? "",
  });
}

onMounted(async () => {
  const tokenType = await verifySession();

  if (tokenType === "recovery" || route.query.mode === "recovery") return navigateTo("/login?mode=recovery");

  await new Promise<void>((resolve) => {
    if (user.value) return resolve();
    const stop = watchEffect(() => {
      if (user.value) {
        stop();
        resolve();
      }
    });
    setTimeout(() => {
      stop();
      resolve();
    }, 3000);
  });

  if (!user.value) {
    push.error("Bu bağlantı artık geçerli değil. Yeni bir bağlantı iste.");
    return navigateTo("/login");
  }

  return navigateTo(user.value.user_metadata?.onboarding_done ? "/" : "/onboarding");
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
