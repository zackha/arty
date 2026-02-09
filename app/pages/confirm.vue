<!-- app/pages/confirm.vue -->
<script setup lang="ts">
import type { WatchStopHandle } from "vue";

const user = useSupabaseUser();
const route = useRoute();

const wantsRecovery = computed(() => String(route.query.mode || "").toLowerCase() === "recovery");

const decided = ref(false);
const startedAt = Date.now();
const MAX_WAIT_MS = 2000;

const decide = (u: any) => {
  if (decided.value) return;
  decided.value = true;

  if (wantsRecovery.value) return void navigateTo("/login?mode=recovery");

  if (!u) return void navigateTo("/login");

  const done = !!u.user_metadata?.onboarding_done;
  return void navigateTo(done ? "/" : "/onboarding");
};

let stop: WatchStopHandle | undefined;

stop = watch(
  user,
  (u) => {
    if (u === undefined) return;

    // user geldi -> karar ver
    if (u) {
      stop?.();
      return decide(u);
    }

    // user hala yok -> kısa süre bekle (PKCE state async gelebiliyor)
    const elapsed = Date.now() - startedAt;
    if (elapsed >= MAX_WAIT_MS) {
      stop?.();
      return decide(null);
    }
  },
  { immediate: true, flush: "post" },
);
</script>

<template>
  <div class="p-4 text-[11px] text-black/60">Doğrulanıyor...</div>
</template>
