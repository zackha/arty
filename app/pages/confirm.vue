<!-- app/pages/confirm.vue -->
<script setup lang="ts">
import type { WatchStopHandle } from "vue";

const user = useSupabaseUser();
const route = useRoute();

const isRecovery = computed(() => String(route.query.mode || "").toLowerCase() === "recovery");

const MAX_WAIT_MS = 2000;
const startedAt = Date.now();
let decided = false;

const go = (to: string) => navigateTo(to);

const finalize = (u: any) => {
  if (decided) return;
  decided = true;

  if (isRecovery.value) return go("/login?mode=recovery");
  if (!u) return go("/login");

  return go(u.user_metadata?.onboarding_done ? "/" : "/onboarding");
};

let stop: WatchStopHandle | undefined;

stop = watch(
  user,
  (u) => {
    if (u === undefined) return;

    if (u) {
      stop?.();
      return finalize(u);
    }

    if (Date.now() - startedAt >= MAX_WAIT_MS) {
      stop?.();
      return finalize(null);
    }
  },
  { immediate: true, flush: "post" },
);
</script>

<template>
  <AuthLayout>
    <section class="w-full max-w-sm mx-auto text-center space-y-3">
      <div class="mx-auto size-8 grid place-items-center">
        <div class="size-6 rounded-full border-2 border-black/15 border-t-black/70 animate-spin" />
      </div>

      <div class="space-y-2">
        <h1 class="text-sm font-semibold tracking-tight">Doğrulanıyor…</h1>
        <p class="text-[11px] text-black/55">Kısa bir süre içinde yönlendirileceksin.</p>
      </div>
    </section>
  </AuthLayout>
</template>
