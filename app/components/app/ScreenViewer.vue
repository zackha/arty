<script setup lang="ts">
// Screen share, viewer side. Asks for the person's screen and shows it once they accept; the stream comes over
// WebRTC, signalled on the private `screen:<sharer>:<viewer>` channel only the two of us can join.
const REQUEST_TIMEOUT_MS = 60_000;

const watching = useState<string>("screen:watch", () => "");
const supabase = useSupabaseClient();
const { me } = useWorkspace();
const { name, user } = useWorkspaceUser(watching);

const stream = shallowRef<MediaStream | null>(null);
const state = ref<"waiting" | "live" | "declined" | "unanswered" | "ended" | "failed">("waiting");
const expanded = ref(false);

const messages = computed<Record<string, string>>(() => ({
  declined: `${name.value} isteği kabul etmedi.`,
  unanswered: `${name.value} yanıt vermedi.`,
  ended: "Ekran paylaşımı sona erdi.",
  failed: "Bağlantı kurulamadı.",
}));

watch(watching, (sharerId, _, onCleanup) => {
  const viewerId = me.value?.auth_user_id;
  if (!sharerId || !viewerId) return;

  state.value = "waiting";
  expanded.value = false;
  const inbox = supabase.channel(`screen:${sharerId}`, { config: { private: true } });
  const channel = supabase.channel(`screen:${sharerId}:${viewerId}`, { config: { private: true } });
  const { pc, send, setRemote } = screenPeer(channel);
  const iceServers = getScreenIceServers(); // fetched while waiting for consent
  const timeout = setTimeout(() => state.value === "waiting" && (state.value = "unanswered"), REQUEST_TIMEOUT_MS);
  let requested = false;

  const answer = async (sdp: RTCSessionDescriptionInit) => {
    clearTimeout(timeout);
    pc.setConfiguration({ iceServers: await iceServers });
    await setRemote(sdp);
    await pc.setLocalDescription();
    await send("answer", { sdp: pc.localDescription });
  };

  pc.ontrack = ({ streams: [remote] }) => (stream.value = remote ?? null);
  // Live only once media flows; the track itself shows up before the connection does.
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "connected") state.value = "live";
    if (pc.connectionState === "failed") state.value = state.value === "live" ? "ended" : "failed";
  };

  channel
    .on("broadcast", { event: "offer" }, ({ payload }) => void answer(payload.sdp).catch(() => (state.value = "failed")))
    .on("broadcast", { event: "declined" }, () => {
      clearTimeout(timeout);
      state.value = "declined";
    })
    .on("broadcast", { event: "stop" }, () => (state.value = "ended"))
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
    pc.close();
    stream.value = null;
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
          <p class="min-w-0 flex-1 truncate text-xs font-semibold">{{ name }}</p>
          <span v-if="state === 'live'" class="flex items-center gap-1 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold">
            <span class="size-1.5 animate-pulse rounded-full bg-red-500" />
            Canlı
          </span>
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
          <video v-show="state === 'live'" :srcObject="stream" autoplay muted playsinline class="size-full object-contain" />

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
