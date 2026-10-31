<script setup lang="ts">
// The bottom-right "Günlük özet" button, with how many things are waiting on the person. Hidden when the
// organization has the brief off.
const { enabled, open, expected, load, show, flush } = useDailyBrief();
const user = useSupabaseUser();
const supabase = useSupabaseClient();

// The intro film, once per person, on a laptop-sized window or larger. Watched to the end is kept in their account
// (user_metadata, like onboarding_done), so it isn't shown again anywhere. In development, ?intro plays it again
// without recording anything.
const route = useRoute();
const replay = import.meta.dev && route.query.intro !== undefined;
const intro = ref(false);
const introWatched = async () => {
  if (replay) return;
  const { error } = await supabase.auth.updateUser({ data: { brief_intro_seen_at: new Date().toISOString() } });
  if (!error) await supabase.auth.refreshSession();
};
// The film ends by opening the brief; the first time it closes after that, a tip points at this button
const tip = ref(false);
let tipOnClose = false;
const openFromIntro = () => {
  tipOnClose = true;
  show();
};
watch(open, (v) => {
  if (v || !tipOnClose) return;
  tipOnClose = false;
  tip.value = true;
});

// While work is waiting on the person, the label takes turns with saying so, every few seconds
const hint = ref(false);
let hintTimer: ReturnType<typeof setInterval> | undefined;
watch(
  () => expected.value.length > 0 && !open.value && !intro.value,
  (waiting) => {
    clearInterval(hintTimer);
    hint.value = false;
    if (waiting) hintTimer = setInterval(() => (hint.value = !hint.value), 10_000);
  },
  { immediate: true },
);

// Loaded once, then refreshed when the window comes back, at most once a minute
let loadedAt = 0;
const refresh = () => {
  loadedAt = Date.now();
  return load();
};
const onVisible = () => {
  if (document.visibilityState === "visible" && Date.now() - loadedAt >= 60_000) refresh();
};
onMounted(async () => {
  // The morning email's link opens the brief, once
  if (route.query.brief !== undefined) {
    open.value = true;
    void navigateTo({ query: {} }, { replace: true });
  }
  document.addEventListener("visibilitychange", onVisible);
  // Actions still waiting out their undo seconds go out if the window closes
  window.addEventListener("pagehide", flush);
  // The film covers the app from the first moment, so no ticket is opened underneath it. The session can be up to an
  // hour old, so whether it was watched is settled by the account itself (watched on another device, or reset),
  // fetched alongside the brief; the film goes away again if the organization has the brief off. An empty brief still
  // gets the film, played with sample work.
  const unseen = (meta?: Record<string, unknown>) => (replay || !meta?.brief_intro_seen_at) && innerWidth >= 1024;
  intro.value = unseen(user.value?.user_metadata);
  const [fresh] = await Promise.all([supabase.auth.getUser().catch(() => null), refresh()]);
  const account = fresh?.data.user?.user_metadata ?? user.value?.user_metadata;
  intro.value = unseen(account) && enabled.value;
});
onBeforeUnmount(() => {
  clearInterval(hintTimer);
  document.removeEventListener("visibilitychange", onVisible);
  window.removeEventListener("pagehide", flush);
});
</script>

<template>
  <button
    v-if="enabled"
    type="button"
    :aria-label="`Günlük özeti aç, ${expected.length} iş bekliyor`"
    class="brief brief-solid brief-press fixed right-7 bottom-7 z-30 flex h-[3.25rem] cursor-pointer items-center gap-2.5 rounded-full pr-3.5 pl-5 text-[1.0625rem] font-semibold text-black"
    @click="((tip = false), show())">
    <!-- The two labels trade widths, so the button grows to the longer one and back -->
    <span class="flex">
      <span
        v-for="(label, i) in ['Günlük özet', 'Sizi bekleyen işler']"
        :key="label"
        class="grid transition-[grid-template-columns,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
        :class="hint === (i === 1) ? 'grid-cols-[1fr]' : 'grid-cols-[0fr] opacity-0'">
        <span class="overflow-hidden whitespace-nowrap">{{ label }}</span>
      </span>
    </span>
    <span v-if="expected.length" class="flex h-[1.375rem] min-w-[1.375rem] items-center justify-center rounded-full bg-(--brief-red) px-1.5 text-[0.8125rem] text-white">
      {{ expected.length }}
    </span>
    <UiSystemIcon v-else name="checkmark.circle.fill" weight="medium" class="size-[1.375rem] text-(--brief-green)" />
  </button>
  <Transition
    enter-active-class="transition duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
    enter-from-class="translate-y-2 scale-95 opacity-0"
    leave-active-class="transition duration-200"
    leave-to-class="opacity-0">
    <div v-if="tip && enabled" class="brief fixed right-7 bottom-24 z-30 w-[18.125rem] origin-bottom-right" role="status">
      <div
        class="rounded-[1.375rem] bg-[rgb(250_250_252/0.9)] p-4 shadow-[inset_0_0_0_0.5px_rgb(0_0_0/0.08),inset_0_1px_0_rgb(255_255_255/0.95),0_24px_60px_-16px_rgb(0_0_0/0.35),0_1px_3px_rgb(0_0_0/0.08)] backdrop-blur-[30px] backdrop-saturate-[1.9]">
        <div class="text-[0.9375rem] font-semibold text-(--brief-label)">Özetiniz burada</div>
        <p class="mt-0.5 text-[0.8125rem] leading-[1.125rem] text-(--brief-secondary)">Her sabah yenilenir. Sizden bekleyen iş olunca sayısı görünür.</p>
        <button
          type="button"
          class="brief-glass-soft brief-press mt-3 h-9 w-full cursor-pointer rounded-full text-[0.9375rem] font-semibold text-(--brief-label)"
          @click="tip = false">
          Tamam
        </button>
      </div>
      <svg class="absolute right-12 -bottom-[0.5625rem]" width="22" height="10" viewBox="0 0 22 10" aria-hidden="true">
        <path d="M0 0h22L13 8.6a3 3 0 0 1-4 0L0 0Z" fill="rgb(250 250 252 / 0.9)" />
      </svg>
    </div>
  </Transition>
  <BriefSheet />
  <BriefIntro v-if="intro" @watched="introWatched" @open="openFromIntro" @close="intro = false" />
</template>
