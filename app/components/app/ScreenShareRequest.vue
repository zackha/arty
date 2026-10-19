<script setup lang="ts">
// Screen share, sharer side. Requests arrive on `screen:<my id>`; nothing is shared until I accept and pick
// what to share in the browser's own picker. I can turn the screen off and carry on over camera and mic,
// or end the call, at any time.
type Session = { viewerId: string; stop: () => void; peer: ReturnType<typeof screenPeer> };

const supabase = useSupabaseClient();
const { me } = useWorkspace();

const request = ref("");
const session = shallowRef<Session | null>(null);
const { name: requesterName, user: requesterUser } = useWorkspaceUser(request);
const { name: viewerName } = useWorkspaceUser(() => session.value?.viewerId ?? "");
// The desktop app can't capture yet and phones have no getDisplayMedia, so only browsers listen.
const canShare = import.meta.client && !window.electron && Boolean(navigator.mediaDevices?.getDisplayMedia);

const sessionChannel = (viewerId: string) => supabase.channel(`screen:${me.value!.auth_user_id}:${viewerId}`, { config: { private: true } });

const decline = (viewerId: string) => {
  const channel = sessionChannel(viewerId);
  void channel
    .httpSend("declined", {})
    .catch(() => {})
    .finally(() => supabase.removeChannel(channel));
};

watch(
  () => me.value?.auth_user_id,
  (myId, _, onCleanup) => {
    if (!myId || !canShare) return;

    const inbox = supabase
      .channel(`screen:${myId}`, { config: { private: true } })
      .on("broadcast", { event: "request" }, ({ payload }) => {
        if (!payload.viewerId) return;
        if (request.value || session.value) return decline(payload.viewerId);
        request.value = payload.viewerId;
      })
      .on("broadcast", { event: "close" }, ({ payload }) => {
        if (request.value === payload.viewerId) request.value = "";
      })
      .subscribe();

    onCleanup(() => {
      session.value?.stop();
      request.value = "";
      void supabase.removeChannel(inbox);
    });
  },
  { immediate: true },
);

const reject = () => {
  decline(request.value);
  request.value = "";
};

const accept = async () => {
  const viewerId = request.value;
  request.value = "";

  let screen: MediaStreamTrack;
  try {
    // Must run straight from the click, before anything else is awaited.
    screen = (await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 } })).getVideoTracks()[0]!;
  } catch {
    return decline(viewerId);
  }

  const channel = sessionChannel(viewerId);
  const peer = screenPeer(channel, await getScreenIceServers());
  const { pc, send, setRemote } = peer;

  const stop = (notify = true) => {
    if (session.value !== current) return;
    session.value = null;
    peer.close();
    const told = notify && channel.state === "joined" ? send("stop") : Promise.resolve();
    void told.finally(() => supabase.removeChannel(channel));
  };
  const current: Session = { viewerId, stop: () => stop(), peer };
  session.value = current;

  peer.addScreen(screen);
  peer.openDevices();
  pc.onconnectionstatechange = () => pc.connectionState === "failed" && stop();

  channel
    .on("broadcast", { event: "answer" }, ({ payload }) => void setRemote(payload.sdp).catch(() => stop()))
    .on("broadcast", { event: "stop" }, () => stop(false))
    .subscribe(async (status) => {
      // Once connected, video flows peer to peer; a channel hiccup (it rejoins by itself) no longer matters.
      if (status === "CHANNEL_ERROR" && pc.connectionState !== "connected") return stop(false);
      if (status !== "SUBSCRIBED" || pc.localDescription) return;
      await pc.setLocalDescription();
      await send("offer", { sdp: pc.localDescription });
    });
};
</script>

<template>
  <div class="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center">
    <Transition name="fade" mode="out-in">
      <div v-if="request" key="request" class="shadow-card pointer-events-auto flex w-80 flex-col gap-3 rounded-2xl bg-white p-4">
        <div class="flex items-center gap-3">
          <UiAvatar :name="requesterName" :path="requesterUser?.avatar_path" size="md" />
          <p class="text-sm leading-snug">
            <span class="font-semibold">{{ requesterName }}</span>
            ekranını görmek istiyor.
          </p>
        </div>
        <p class="text-xs text-black/50">İzin verirsen neyi paylaşacağını sen seçersin; ekranı istediğin an kapatabilir ya da görüşmeyi bitirebilirsin.</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="button bg-black/40 px-3.5" @click="reject">Reddet</button>
          <button type="button" class="button bg-black px-3.5" @click="accept">İzin ver</button>
        </div>
      </div>

      <div v-else-if="session" key="session" class="flex flex-col items-center gap-2">
        <div class="shadow-card pointer-events-auto flex items-center gap-2.5 rounded-full bg-white py-1.5 pr-1.5 pl-3.5">
          <span class="size-2 animate-pulse rounded-full bg-red-500" />
          <p v-if="session.peer.media.mine.screen" class="text-xs font-medium">
            Ekranın <span class="font-semibold">{{ viewerName }}</span> ile paylaşılıyor
          </p>
          <p v-else class="text-xs font-medium">
            <span class="font-semibold">{{ viewerName }}</span> ile görüşüyorsun
          </p>
          <UIcon v-if="session.peer.media.theirs.mic" name="i-heroicons-microphone-solid" class="size-3.5 text-emerald-500" />
          <button
            v-for="device in SCREEN_DEVICES"
            :key="device.id"
            type="button"
            :aria-label="session.peer.media.mine[device.id] ? device.turnOff : device.turnOn"
            class="flex size-7 cursor-pointer items-center justify-center rounded-full transition active:scale-95"
            :class="session.peer.media.mine[device.id] ? 'bg-black text-white' : 'bg-black/5 text-black/40 hover:text-black'"
            @click="session.peer.toggle(device.id)">
            <UIcon :name="device.icon" class="size-3.5" />
          </button>
          <button type="button" class="button bg-red-600 px-3 text-xs" @click="session.stop()">Bitir</button>
        </div>
        <video
          v-if="session.peer.media.theirs.camera"
          :srcObject="session.peer.media.face"
          autoplay
          muted
          playsinline
          class="shadow-card pointer-events-auto aspect-video w-56 rounded-2xl bg-zinc-900 object-cover" />
        <audio :srcObject="session.peer.media.voice" autoplay />
      </div>
    </Transition>
  </div>
</template>
