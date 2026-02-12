<!-- app/pages/confirm.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();
const route = useRoute();

const isRecovery = computed(() => String(route.query.mode || "").toLowerCase() === "recovery");

const MAX_WAIT_MS = 2000;
let decided = false;
let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
let stopAuthListener: (() => void) | undefined;

const go = (to: string) => navigateTo(to);

const finalize = (u: any) => {
  if (decided) return;
  decided = true;

  if (isRecovery.value) return go("/login?mode=recovery");
  if (!u) return go("/login");

  return go(u.user_metadata?.onboarding_done ? "/" : "/onboarding");
};

const tryResolveSessionFromUrl = async () => {
  if (!process.client) return;

  const hashRaw = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
  const hash = new URLSearchParams(hashRaw);
  const accessToken = hash.get("access_token");
  const refreshToken = hash.get("refresh_token");

  if (accessToken && refreshToken) {
    const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
    if (error) return;
    return;
  }

  const code = route.query.code;
  if (typeof code === "string" && code) {
    await supabase.auth.exchangeCodeForSession(code);
  }
};

const readCurrentUser = async () => {
  const { data } = await supabase.auth.getUser();
  if (data.user) return data.user;

  const { data: sessionData } = await supabase.auth.getSession();
  return sessionData.session?.user ?? null;
};

onMounted(() => {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    if (decided) return;
    if (session?.user) finalize(session.user);
  });

  stopAuthListener = () => data.subscription.unsubscribe();

  fallbackTimer = setTimeout(() => {
    if (decided) return;
    finalize(null);
  }, MAX_WAIT_MS);

  (async () => {
    await tryResolveSessionFromUrl();
    const currentUser = await readCurrentUser();
    finalize(currentUser);
  })();
});

onBeforeUnmount(() => {
  stopAuthListener?.();
  if (fallbackTimer) clearTimeout(fallbackTimer);
});
</script>

<template>
  <Auth>
    <section class="w-full max-w-sm mx-auto text-center space-y-3">
      <div class="mx-auto size-8 grid place-items-center">
        <div class="size-6 rounded-full border-2 border-black/15 border-t-black/70 animate-spin" />
      </div>

      <div class="space-y-2">
        <h1 class="text-sm font-semibold tracking-tight">Doğrulanıyor…</h1>
        <p class="text-[11px] text-black/55">Kısa bir süre içinde yönlendirileceksin.</p>
      </div>
    </section>
  </Auth>
</template>
