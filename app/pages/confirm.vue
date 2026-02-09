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
    <span>Doğrulanıyor...</span>
  </AuthLayout>
</template>
