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
watch(
  () => call.value?.id,
  () => (expanded.value = false),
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
          @click="expanded = !expanded">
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

    <button
      v-if="live && theirVideo && !expanded"
      type="button"
      aria-label="Büyüt"
      class="pointer-events-auto w-72 cursor-pointer overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-black/20"
      @click="expanded = true">
      <video :srcObject="media.theirs.screen ? media.screen : media.face" autoplay muted playsinline class="aspect-video w-full object-contain" />
    </button>
  </div>

  <div v-if="call && media && live && theirVideo && expanded" class="fixed inset-0 z-40 flex bg-black/70 p-6 pt-16" @click.self="expanded = false">
    <div class="relative size-full overflow-hidden rounded-2xl bg-zinc-950">
      <video v-if="media.theirs.screen" :srcObject="media.screen" autoplay muted playsinline class="size-full object-contain" />
      <video
        v-if="media.theirs.camera"
        :srcObject="media.face"
        autoplay
        muted
        playsinline
        class="bg-zinc-900"
        :class="media.theirs.screen ? 'absolute right-3 bottom-3 aspect-video w-1/5 rounded-xl object-cover ring-1 ring-white/15' : 'absolute inset-0 size-full object-contain'" />
    </div>
  </div>

  <audio v-if="call && media" :srcObject="media.voice" autoplay />
</template>
