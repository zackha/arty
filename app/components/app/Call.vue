<script setup lang="ts">
// A call in progress, the same on both sides: a strip at the top that never covers the work, a small preview of
// their screen or camera when one is on, and a full stage on demand. The strip stays on top of the stage.
const { call } = useCall();
const { name, user } = useWorkspaceUser(() => call.value?.userId ?? "");

const media = computed(() => call.value?.peer.media);
const live = computed(() => call.value?.state === "live");
const theirVideo = computed(() => Boolean(media.value?.theirs.screen || media.value?.theirs.camera));
const devices = computed(() => CALL_DEVICES.filter((device) => (device.id === "screen" ? canShareScreen() : canUseCallDevices())));
const expanded = ref(false);
watch([() => call.value?.id, theirVideo], () => (expanded.value = false));

// The stage grows out of the preview and shrinks back into it: the box animates between the two rects,
// so the video keeps its proportions the whole way. Skipped for reduced motion.
const MORPH_MS = 450;
const MORPH_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const preview = ref<HTMLElement>();
const stage = ref<HTMLElement>();
const shade = ref<HTMLElement>();
let morphing = false;

const morph = (from: DOMRect, to: DOMRect, closing: boolean) => {
  const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : MORPH_MS;
  const small = { width: `${from.width}px`, height: `${from.height}px`, transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` };
  const full = { width: `${to.width}px`, height: `${to.height}px`, transform: "none" };
  shade.value?.animate([{ opacity: closing ? 1 : 0 }, { opacity: closing ? 0 : 1 }], { duration, easing: "ease-out", fill: "forwards" });
  return stage.value!.animate(closing ? [full, small] : [small, full], { duration, easing: MORPH_EASE, fill: "forwards" }).finished;
};

const grow = async () => {
  if (expanded.value || morphing || !preview.value) return;
  morphing = true;
  const from = preview.value.getBoundingClientRect();
  expanded.value = true;
  await nextTick();
  await morph(from, stage.value!.getBoundingClientRect(), false).catch(() => {});
  stage.value?.getAnimations().forEach((animation) => animation.cancel());
  morphing = false;
  showHint();
};

const shrink = async () => {
  if (!expanded.value || morphing || !stage.value || !preview.value) return;
  morphing = true;
  hintVisible.value = false;
  await morph(preview.value.getBoundingClientRect(), stage.value.getBoundingClientRect(), true).catch(() => {});
  expanded.value = false;
  morphing = false;
};

// On the stage, "Küçült · Esc" and the pointer show while it moves and fade once it rests, like a video player.
const hintVisible = ref(false);
let hintTimer: ReturnType<typeof setTimeout> | undefined;
const showHint = () => {
  hintVisible.value = true;
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => (hintVisible.value = false), 1600);
};
const onKey = (event: KeyboardEvent) => event.key === "Escape" && expanded.value && void shrink();
onMounted(() => window.addEventListener("keydown", onKey));
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKey);
  clearTimeout(hintTimer);
});

// A quiet ringback while the other side hasn't answered yet.
watch(
  () => call.value?.state === "ringing",
  (ringing, _, onCleanup) => ringing && onCleanup(playCallSound("ringback")),
  { immediate: true },
);

const status = computed(() => {
  const state = call.value?.state;
  if (state === "ringing") return "Bekleniyor…";
  if (state === "connecting") return "Bağlanılıyor…";
  if (state === "declined") return call.value?.reply || "Şu an müsait değil.";
  if (state === "unanswered") return "Yanıt vermedi.";
  if (state === "ended") return "Görüşme sona erdi.";
  if (state === "failed") return "Bağlantı kurulamadı.";
  return "";
});

const now = ref(Date.now());
let tick: ReturnType<typeof setInterval> | undefined;
onMounted(() => (tick = setInterval(() => (now.value = Date.now()), 1000)));
onBeforeUnmount(() => clearInterval(tick));
const elapsed = computed(() => {
  const seconds = Math.max(0, Math.floor((now.value - (call.value?.since ?? now.value)) / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
});
</script>

<template>
  <div v-if="call && media" class="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2">
    <div class="pointer-events-auto flex items-center gap-2 rounded-full bg-zinc-950 py-1.5 pr-1.5 pl-2 text-white shadow-2xl ring-1 ring-black/20">
      <UiAvatar :name="name" :path="user?.avatar_path" size="2xs" />
      <p class="max-w-40 truncate text-xs font-semibold">{{ name }}</p>
      <UIcon v-if="live && media.theirs.mic" name="i-heroicons-microphone-solid" class="size-3 shrink-0 text-emerald-400" />

      <template v-if="live">
        <span class="mr-1 text-xs text-white/50 tabular-nums">{{ elapsed }}</span>
        <button
          v-for="device in devices"
          :key="device.id"
          type="button"
          :aria-label="media.mine[device.id] ? device.turnOff : device.turnOn"
          class="flex size-7 cursor-pointer items-center justify-center rounded-full transition active:scale-95"
          :class="media.mine[device.id] ? 'bg-white text-black' : 'bg-white/10 text-white/50 hover:text-white'"
          @click="call.peer.toggle(device.id)">
          <UIcon :name="device.icon" class="size-3.5" />
        </button>
        <button
          v-if="theirVideo"
          type="button"
          :aria-label="expanded ? 'Küçült' : 'Büyüt'"
          class="flex size-7 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/70 transition hover:bg-white hover:text-black active:scale-95"
          @click="expanded ? shrink() : grow()">
          <UIcon :name="expanded ? 'i-akar-icons-normal-screen' : 'i-akar-icons-full-screen'" class="size-3.5" />
        </button>
      </template>
      <span v-else class="mr-1 flex items-center gap-1.5 text-xs text-white/60">
        <UiSpinner v-if="call.state === 'ringing' || call.state === 'connecting'" class="size-3" />
        {{ status }}
      </span>

      <button
        v-if="live || call.state === 'ringing' || call.state === 'connecting'"
        type="button"
        class="flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-red-600 px-3 text-xs font-semibold transition hover:bg-red-500 active:scale-95"
        @click="call.hangUp()">
        <UIcon name="i-heroicons-phone-x-mark-solid" class="size-3.5" />
        Bitir
      </button>
      <button
        v-else
        type="button"
        aria-label="Kapat"
        class="flex size-7 cursor-pointer items-center justify-center rounded-full bg-white/10 transition hover:bg-white hover:text-black"
        @click="call.hangUp()">
        <UiSystemIcon name="xmark" weight="medium" class="size-2.5" />
      </button>
    </div>

    <!-- Stays in place, hidden, while the stage is open: the stage shrinks back into its spot. -->
    <button
      v-if="live && theirVideo"
      ref="preview"
      type="button"
      aria-label="Büyüt"
      class="group pointer-events-auto relative w-72 cursor-default overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-black/20 transition duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.75 hover:scale-[1.035] hover:shadow-[0_20px_44px_rgba(0,0,0,0.32)]"
      :class="{ invisible: expanded }"
      @click="grow">
      <video :srcObject="media.theirs.screen ? media.screen : media.face" autoplay muted playsinline class="aspect-video w-full object-contain" />
      <span class="absolute inset-0 grid place-items-center bg-black/0 transition-colors duration-200 group-hover:bg-black/30">
        <span
          class="flex h-7.5 scale-90 items-center gap-1.5 rounded-full bg-white/20 px-3 text-xs font-semibold text-white opacity-0 ring-1 ring-white/25 backdrop-blur-md transition duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ring-inset group-hover:scale-100 group-hover:opacity-100">
          <UIcon name="i-akar-icons-full-screen" class="size-3" />
          Büyüt
        </span>
      </span>
    </button>
  </div>

  <!-- Anywhere on the stage, the video included, shrinks it back: the mirror of clicking the preview to grow it. -->
  <div
    v-if="call && media && live && theirVideo && expanded"
    class="fixed inset-0 z-40 flex p-6 pt-16"
    :class="hintVisible ? 'cursor-default' : 'cursor-none'"
    @click="shrink"
    @pointermove="showHint">
    <div ref="shade" class="absolute inset-0 bg-black/70" />
    <div ref="stage" class="relative size-full overflow-hidden rounded-2xl bg-zinc-950">
      <video v-if="media.theirs.screen" :srcObject="media.screen" autoplay muted playsinline class="size-full object-contain" />
      <video
        v-if="media.theirs.camera"
        :srcObject="media.face"
        autoplay
        muted
        playsinline
        class="bg-zinc-900"
        :class="media.theirs.screen ? 'absolute right-3 bottom-3 aspect-video w-1/5 rounded-xl object-cover ring-1 ring-white/15' : 'absolute inset-0 size-full object-contain'" />
      <span
        class="pointer-events-none absolute bottom-4 left-1/2 flex h-7.5 -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-semibold whitespace-nowrap text-white ring-1 ring-white/20 backdrop-blur-md transition duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ring-inset"
        :class="hintVisible ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0'">
        <UIcon name="i-akar-icons-normal-screen" class="size-3" />
        Küçült ·
        <kbd class="rounded border border-b-2 border-white/35 px-1 font-sans text-[10px]">Esc</kbd>
      </span>
    </div>
  </div>

  <audio v-if="call && media" :srcObject="media.voice" autoplay />
</template>
