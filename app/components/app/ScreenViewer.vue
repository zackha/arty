<script setup lang="ts">
// Screen share, viewer side. Asks for the person's screen and shows it once they accept; the stream comes over
// WebRTC, signalled on the private `screen:<sharer>:<viewer>` channel only the two of us can join.
const REQUEST_TIMEOUT_MS = 60_000;

const watching = useState<string>("screen:watch", () => "");
const supabase = useSupabaseClient();
const { me } = useWorkspace();
const { name, user } = useWorkspaceUser(watching);

const peer = shallowRef<ReturnType<typeof screenPeer> | null>(null);
const state = ref<"waiting" | "live" | "declined" | "unanswered" | "ended" | "failed">("waiting");
const expanded = ref(false);
// The desktop app has no mic or camera permission set up yet; there it only watches and listens.
const canUseDevices = import.meta.client && !window.electron && Boolean(navigator.mediaDevices?.getUserMedia);
const devices = SCREEN_DEVICES.filter((device) => !device.sharerOnly);

const messages = computed<Record<string, string>>(() => ({
  declined: `${name.value} isteği kabul etmedi.`,
  unanswered: `${name.value} yanıt vermedi.`,
  ended: "Görüşme sona erdi.",
  failed: "Bağlantı kurulamadı.",
}));

watch(watching, (sharerId, _, onCleanup) => {
  const viewerId = me.value?.auth_user_id;
  if (!sharerId || !viewerId) return;

  state.value = "waiting";
  expanded.value = false;
  const inbox = supabase.channel(`screen:${sharerId}`, { config: { private: true } });
  const channel = supabase.channel(`screen:${sharerId}:${viewerId}`, { config: { private: true } });
  const session = (peer.value = screenPeer(channel));
  const { pc, send, setRemote } = session;
  const iceServers = getScreenIceServers(); // fetched while waiting for consent
  const timeout = setTimeout(() => state.value === "waiting" && (state.value = "unanswered"), REQUEST_TIMEOUT_MS);
  let requested = false;

  const answer = async (sdp: RTCSessionDescriptionInit) => {
    clearTimeout(timeout);
    pc.setConfiguration({ iceServers: await iceServers });
    await setRemote(sdp);
    session.openDevices();
    await pc.setLocalDescription();
    await send("answer", { sdp: pc.localDescription });
  };

  // However it ends, this side's mic and camera are released at once; the window stays to say why.
  const end = (reason: "ended" | "failed") => {
    state.value = reason;
    session.close();
  };

  // Live only once media flows; the track itself shows up before the connection does.
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "connected") state.value = "live";
    if (pc.connectionState === "failed") end(state.value === "live" ? "ended" : "failed");
  };

  channel
    .on("broadcast", { event: "offer" }, ({ payload }) => void answer(payload.sdp).catch(() => end("failed")))
    .on("broadcast", { event: "declined" }, () => {
      clearTimeout(timeout);
      state.value = "declined";
    })
    .on("broadcast", { event: "stop" }, () => end("ended"))
    .subscribe((status) => {
      if (status === "SUBSCRIBED" && !requested) {
        requested = true;
        inbox.httpSend("request", { viewerId }).catch(() => (state.value = "failed"));
      }
      // Once connected, video flows peer to peer; a channel hiccup (it rejoins by itself) no longer matters.
      if (status === "CHANNEL_ERROR" && state.value === "waiting") state.value = "failed";
    });

  onCleanup(() => {
    clearTimeout(timeout);
    session.close();
    peer.value = null;
    // Withdraws a pending request and ends a live session.
    void inbox
      .httpSend("close", { viewerId })
      .catch(() => {})
      .finally(() => supabase.removeChannel(inbox));
    const told = channel.state === "joined" ? send("stop") : Promise.resolve();
    void told.finally(() => supabase.removeChannel(channel));
  });
});
</script>

<template>
  <Transition name="fade">
    <div v-if="watching" class="fixed z-50" :class="expanded ? 'inset-0 flex items-center justify-center bg-black/60 p-6' : 'right-3 bottom-3'" @click.self="expanded = false">
      <div class="flex flex-col overflow-hidden rounded-2xl bg-zinc-950 shadow-2xl ring-1 ring-black/20" :class="expanded ? 'size-full' : 'w-96'">
        <header class="flex items-center gap-2 py-1.5 pr-1.5 pl-2 text-white">
          <UiAvatar :name="name" :path="user?.avatar_path" size="2xs" />
          <p class="min-w-0 truncate text-xs font-semibold">{{ name }}</p>
          <UIcon v-if="peer?.media.theirs.mic" name="i-heroicons-microphone-solid" class="size-3 shrink-0 text-emerald-400" />
          <span class="flex-1" />
          <span v-if="state === 'live'" class="flex items-center gap-1 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold">
            <span class="size-1.5 animate-pulse rounded-full bg-red-500" />
            Canlı
          </span>
          <template v-if="state === 'live' && canUseDevices && peer">
            <button
              v-for="device in devices"
              :key="device.id"
              type="button"
              :aria-label="peer.media.mine[device.id] ? device.turnOff : device.turnOn"
              class="flex size-6 cursor-pointer items-center justify-center rounded-full transition active:scale-95"
              :class="peer.media.mine[device.id] ? 'bg-white text-black' : 'bg-white/10 text-white/50 hover:text-white'"
              @click="peer.toggle(device.id)">
              <UIcon :name="device.icon" class="size-3" />
            </button>
          </template>
          <button
            type="button"
            :aria-label="expanded ? 'Küçült' : 'Büyüt'"
            class="flex size-6 cursor-pointer items-center justify-center rounded-full bg-white/10 transition hover:bg-white hover:text-black active:scale-95"
            @click="expanded = !expanded">
            <UIcon :name="expanded ? 'i-akar-icons-normal-screen' : 'i-akar-icons-full-screen'" class="size-3" />
          </button>
          <button
            type="button"
            aria-label="Kapat"
            class="flex size-6 cursor-pointer items-center justify-center rounded-full bg-white/10 transition hover:bg-white hover:text-black active:scale-95"
            @click="watching = ''">
            <UiSystemIcon name="xmark" weight="medium" class="size-2.5" />
          </button>
        </header>

        <div class="relative flex items-center justify-center bg-black" :class="expanded ? 'min-h-0 flex-1' : 'aspect-video'">
          <video v-show="state === 'live' && peer?.media.theirs.screen" :srcObject="peer?.media.screen" autoplay muted playsinline class="size-full object-contain" />
          <!-- Their camera sits in the corner while the screen is on, and takes the whole frame once it's off. -->
          <video
            v-if="state === 'live' && peer?.media.theirs.camera"
            :srcObject="peer.media.face"
            autoplay
            muted
            playsinline
            class="bg-zinc-900"
            :class="
              peer.media.theirs.screen ? 'absolute right-2 bottom-2 aspect-video w-1/4 rounded-lg object-cover ring-1 ring-white/15' : 'absolute inset-0 size-full object-contain'
            " />
          <div v-if="state === 'live' && peer && !peer.media.theirs.screen && !peer.media.theirs.camera" class="flex flex-col items-center gap-2 text-xs font-medium text-white/60">
            <UiAvatar :name="name" :path="user?.avatar_path" size="xl" />
            {{ name }} ekranını kapattı.
          </div>
          <audio :srcObject="peer?.media.voice" autoplay />

          <div v-if="state === 'waiting'" class="flex items-center gap-2 px-6 text-center text-xs font-medium text-white/60">
            <UiSpinner class="size-3.5 shrink-0" />
            {{ name }} kişisinin onayı bekleniyor…
          </div>
          <p v-else-if="state !== 'live'" class="px-6 text-center text-xs font-medium text-white/60">{{ messages[state] }}</p>
        </div>
      </div>
    </div>
  </Transition>
</template>
