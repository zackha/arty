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
  <div v-if="call && media" class="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center">
    <div class="flex flex-col gap-2">
      <div class="pointer-events-auto flex items-center gap-2">
        <div class="call-glass flex h-10 items-center gap-2 pr-4 pl-1.5 text-[13px] font-semibold whitespace-nowrap">
          <UiAvatar :name="name" :path="user?.avatar_path" size="2xs" class="size-7" />
          <p class="max-w-40 truncate">{{ name }}</p>
          <template v-if="live">
            <!-- Keeps its place when off: the row sets the preview's width, which shouldn't jump when they mute. -->
            <UiSystemIcon name="microphone.fill" weight="medium" class="size-3.25 text-emerald-400" :class="{ invisible: !media.theirs.mic }" />
            <span class="font-normal text-white/60 tabular-nums">{{ elapsed }}</span>
          </template>
          <template v-else>
            <span class="font-normal text-white/60">{{ status }}</span>
            <UiSpinner v-if="call.state === 'ringing' || call.state === 'connecting'" class="size-3" />
          </template>
        </div>

        <template v-if="live">
          <button
            v-for="device in devices"
            :key="device.id"
            type="button"
            :aria-label="media.mine[device.id] ? device.turnOff : device.turnOn"
            :title="media.mine[device.id] ? device.turnOff : device.turnOn"
            class="call-glass call-button"
            :class="{ 'bg-white text-black hover:bg-zinc-200': media.mine[device.id] }"
            @click="call.peer.toggle(device.id)">
            <UiSystemIcon :name="media.mine[device.id] ? device.icon : device.iconOff" weight="medium" class="size-4.25" />
          </button>
          <button
            v-if="theirVideo"
            type="button"
            :aria-label="expanded ? 'Küçült' : 'Büyüt'"
            :title="expanded ? 'Küçült' : 'Büyüt'"
            class="call-glass call-button"
            @click="expanded ? shrink() : grow()">
            <UIcon :name="expanded ? 'i-akar-icons-normal-screen' : 'i-akar-icons-full-screen'" class="size-3.75" />
          </button>
        </template>

        <button v-if="live || call.state === 'ringing' || call.state === 'connecting'" type="button" class="call-pill bg-[#e93232] hover:bg-[#f04545]" @click="call.hangUp()">
          Bitir
        </button>
        <button v-else type="button" aria-label="Kapat" class="call-glass call-button" @click="call.hangUp()">
          <UiSystemIcon name="xmark" weight="medium" class="size-3" />
        </button>
      </div>

      <!-- As wide as the row above, without adding to its width. Stays in place, hidden, while the stage is open: the stage shrinks back into its spot. -->
      <button
        v-if="live && theirVideo"
        ref="preview"
        type="button"
        aria-label="Büyüt"
        class="group pointer-events-auto relative w-0 min-w-full cursor-default overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-black/20"
        :class="{ invisible: expanded }"
        @click="grow">
        <video :srcObject="media.theirs.screen ? media.screen : media.face" autoplay muted playsinline class="aspect-video w-full object-contain" />
        <span class="absolute inset-0 grid place-items-center bg-black/0 transition-colors duration-200 group-hover:bg-black/30">
          <span
            class="flex h-7.5 items-center gap-1.5 rounded-full bg-black/60 px-3 text-xs font-semibold text-white opacity-0 ring-1 ring-white/20 transition-opacity duration-200 ring-inset group-hover:opacity-100">
            <UIcon name="i-akar-icons-full-screen" class="size-3" />
            Büyüt
          </span>
        </span>
      </button>
    </div>
  </div>

  <!-- Anywhere on the stage, the video included, shrinks it back: the mirror of clicking the preview to grow it. -->
  <div
    v-if="call && media && live && theirVideo && expanded"
    class="fixed inset-0 z-40 flex p-6 pt-16"
    :class="hintVisible ? 'cursor-default' : 'cursor-none'"
    @click="shrink"
    @pointermove="showHint">
    <div ref="shade" class="absolute inset-0 bg-black/40 backdrop-blur-md" />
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
        class="pointer-events-none absolute bottom-4 left-1/2 flex h-7.5 -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/60 px-3 text-xs font-semibold whitespace-nowrap text-white ring-1 ring-white/20 transition-opacity duration-200 ring-inset"
        :class="hintVisible ? 'opacity-100' : 'opacity-0'">
        <UIcon name="i-akar-icons-normal-screen" class="size-3" />
        Küçült ·
        <kbd class="rounded border border-b-2 border-white/35 px-1 font-sans text-[10px]">Esc</kbd>
      </span>
    </div>
  </div>

  <audio v-if="call && media" :srcObject="media.voice" autoplay />
</template>
