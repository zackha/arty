// Calls between two people over WebRTC, signalled on a private Realtime channel.
export type CallIntent = "talk" | "video" | "screen";
export type CallDevice = "screen" | "mic" | "camera";

export const CALL_INTENTS = [
  { id: "talk", icon: "i-heroicons-phone-solid", label: "Konuş" },
  { id: "video", icon: "i-heroicons-video-camera-solid", label: "Görüntülü" },
  { id: "screen", icon: "i-heroicons-tv-solid", label: "Ekranı izle" },
] as const;

export const CALL_DEVICES = [
  { id: "screen", icon: "tv.fill", iconOff: "tv.slash.fill", turnOn: "Ekranı paylaş", turnOff: "Ekranı kapat" },
  { id: "mic", icon: "microphone.fill", iconOff: "microphone.slash.fill", turnOn: "Mikrofonu aç", turnOff: "Mikrofonu kapat" },
  { id: "camera", icon: "video.fill", iconOff: "video.slash.fill", turnOn: "Kamerayı aç", turnOff: "Kamerayı kapat" },
] as const;

// Phones can't share a screen. The desktop app shares through its own picker (electron/main.cjs, ScreenPicker).
export const canUseCallDevices = () => import.meta.client && Boolean(navigator.mediaDevices?.getUserMedia);
export const canShareScreen = () => canUseCallDevices() && Boolean(navigator.mediaDevices.getDisplayMedia);

// Which transceiver carries each device: created in this order on both ends, so the m-line order tells them apart.
const CALL_LINES = { screen: ["video", 0], mic: ["audio", 0], camera: ["video", 1] } as const;
const SCREEN_BITRATE = 6_000_000;

type Channel = ReturnType<ReturnType<typeof useSupabaseClient>["channel"]>;

// One side of a call. Screen, mic and camera each have a line from the start, so any of them can come and go
// without renegotiating. The callee offers once its side is ready; the caller answers.
export const callPeer = (channel: Channel, on: { connected: () => void; failed: () => void }) => {
  const pc = new RTCPeerConnection();
  const iceServers = $fetch<RTCIceServer[]>("/api/screen/ice-servers").catch(() => []);
  const send = (event: string, payload: object = {}) => channel.send({ type: "broadcast", event, payload });
  const media = reactive({
    screen: null as MediaStream | null, // the other side's screen
    voice: null as MediaStream | null, // the other side's mic
    face: null as MediaStream | null, // the other side's camera
    mine: { screen: false, mic: false, camera: false },
    theirs: { screen: false, mic: false, camera: false },
  });

  const line = (device: CallDevice) => {
    const [kind, index] = CALL_LINES[device];
    return pc.getTransceivers().filter((t) => t.receiver.track.kind === kind)[index];
  };
  // VP9 keeps text and sharp edges far cleaner than the default VP8, and the default ~2.5 Mbps cap blurs a
  // Retina screen. Congestion control still lowers the rate on a weak connection.
  const tuneScreenLine = () => {
    const transceiver = line("screen")!;
    const codecs = RTCRtpReceiver.getCapabilities("video")?.codecs ?? [];
    const vp9 = codecs.filter((codec) => codec.mimeType === "video/VP9");
    if (vp9.length) transceiver.setCodecPreferences([...vp9, ...codecs.filter((codec) => !vp9.includes(codec))]);
    const params = transceiver.sender.getParameters();
    if (!params.encodings[0]) return;
    params.encodings[0].maxBitrate = SCREEN_BITRATE;
    void transceiver.sender.setParameters(params).catch(() => {});
  };
  const openLines = () => {
    for (const device of ["screen", "mic", "camera"] as const) (line(device) ?? pc.addTransceiver(CALL_LINES[device][0])).direction = "sendrecv";
    tuneScreenLine();
  };

  // ICE candidates can arrive before the offer or answer they belong to; they wait until it is applied.
  const held: RTCIceCandidateInit[] = [];
  const add = (candidate: RTCIceCandidateInit) => void pc.addIceCandidate(candidate).catch(() => {});
  const setRemote = async (sdp: RTCSessionDescriptionInit) => {
    await pc.setRemoteDescription(sdp);
    held.splice(0).forEach(add);
  };

  const negotiate = async (offer?: RTCSessionDescriptionInit) => {
    pc.setConfiguration({ iceServers: await iceServers });
    if (offer) {
      await setRemote(offer);
      openLines();
    }
    await pc.setLocalDescription();
    await send(offer ? "answer" : "offer", { sdp: pc.localDescription });
  };

  const sendDevices = () => channel.state === "joined" && void send("devices", { ...media.mine });

  pc.onicecandidate = ({ candidate }) => candidate && void send("ice", { candidate });
  pc.ontrack = ({ track, transceiver }) => {
    const stream = new MediaStream([track]);
    if (transceiver === line("mic")) media.voice = stream;
    else if (transceiver === line("camera")) media.face = stream;
    else media.screen = stream;
  };
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "connected") {
      sendDevices();
      on.connected();
    }
    if (pc.connectionState === "failed") on.failed();
  };

  channel
    .on("broadcast", { event: "ice" }, ({ payload }) => (pc.remoteDescription ? add(payload.candidate) : held.push(payload.candidate)))
    .on("broadcast", { event: "offer" }, ({ payload }) => void negotiate(payload.sdp).catch(on.failed))
    .on("broadcast", { event: "answer" }, ({ payload }) => void setRemote(payload.sdp).catch(on.failed))
    .on("broadcast", { event: "devices" }, ({ payload }) => Object.assign(media.theirs, payload));

  // Text stays sharp on a weak connection (frames drop instead of resolution), and the browser's own
  // "Stop sharing" button only turns the screen off.
  const prepareScreen = (track: MediaStreamTrack) => {
    track.contentHint = "detail";
    track.onended = () => media.mine.screen && void toggle("screen");
    return track;
  };
  const capture = (device: CallDevice) => {
    if (device === "screen") return navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 } });
    // Without a size Chrome opens the camera at 640×480; "ideal" lets cameras without 720p fall back.
    return navigator.mediaDevices.getUserMedia(device === "mic" ? { audio: true } : { video: { width: { ideal: 1280 }, height: { ideal: 720 } } });
  };

  // One switch at a time per device, so a double click can't open a second one that never gets released.
  const switching = new Set<CallDevice>();
  const toggle = async (device: CallDevice) => {
    if (switching.has(device)) return;
    switching.add(device);
    const on = !media.mine[device];
    try {
      line(device)?.sender.track?.stop();
      let track = on ? (await capture(device)).getTracks()[0]! : null;
      if (pc.signalingState === "closed") return track?.stop();
      if (track && device === "screen") track = prepareScreen(track);
      await line(device)?.sender.replaceTrack(track);
      media.mine[device] = on;
      sendDevices();
    } catch {
      // Closing the screen picker is a normal "never mind"; a blocked mic or camera needs saying.
      if (device === "mic") push.error("Mikrofona erişilemedi.");
      if (device === "camera") push.error("Kameraya erişilemedi.");
    } finally {
      switching.delete(device);
    }
  };

  const close = () => {
    pc.getSenders().forEach((sender) => sender.track?.stop());
    pc.close();
  };

  return { media, openLines, negotiate, toggle, close };
};
