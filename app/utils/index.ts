export const PRIORITY_META = {
  low: {
    label: TICKET_PRIORITY_LABELS.low,
    icon: "i-akar-icons-circle-fill",
    tone: "text-zinc-700 ring ring-inset ring-zinc-600 bg-zinc-200",
    menuIconClass: "text-zinc-400 group-data-highlighted:not-group-data-disabled:text-zinc-600",
  },
  medium: {
    label: TICKET_PRIORITY_LABELS.medium,
    icon: "i-akar-icons-circle-fill",
    tone: "text-sky-700 ring ring-inset ring-sky-600 bg-sky-200",
    menuIconClass: "text-sky-500 group-data-highlighted:not-group-data-disabled:text-sky-600",
  },
  high: {
    label: TICKET_PRIORITY_LABELS.high,
    icon: "i-akar-icons-circle-fill",
    tone: "text-orange-700 ring ring-inset ring-orange-600 bg-orange-200",
    menuIconClass: "text-orange-500 group-data-highlighted:not-group-data-disabled:text-orange-600",
  },
  urgent: {
    label: TICKET_PRIORITY_LABELS.urgent,
    icon: "i-akar-icons-circle-alert-fill",
    tone: "text-red-600 ring ring-inset ring-red-300 bg-red-50",
    menuIconClass: "text-red-600 group-data-highlighted:not-group-data-disabled:text-red-700",
  },
} as const satisfies Record<TicketPriority, { label: string; icon: string; tone: string; menuIconClass: string }>;

export const STATUS_META = {
  all: {
    label: "Tüm talepler",
    icon: "archivebox",
    tone: "text-zinc-600 bg-zinc-100",
    tab: "bg-zinc-600",
    menuIconClass: "text-zinc-500 group-data-highlighted:not-group-data-disabled:text-zinc-600",
  },
  open: {
    label: TICKET_STATUS_LABELS.open,
    icon: "smallcircle.filled.circle",
    tone: "text-green-700 bg-green-100",
    tab: "bg-green-600",
    menuIconClass: "text-green-600 group-data-highlighted:not-group-data-disabled:text-green-700",
  },
  in_progress: {
    label: TICKET_STATUS_LABELS.in_progress,
    icon: "clock.fill",
    tone: "text-amber-500 bg-amber-100",
    tab: "bg-orange-500",
    menuIconClass: "text-amber-500 group-data-highlighted:not-group-data-disabled:text-amber-600",
  },
  resolved: {
    label: TICKET_STATUS_LABELS.resolved,
    icon: "checkmark.circle.fill",
    tone: "text-blue-500 bg-blue-100",
    tab: "bg-blue-500",
    menuIconClass: "text-blue-600 group-data-highlighted:not-group-data-disabled:text-blue-700",
  },
  closed: {
    label: TICKET_STATUS_LABELS.closed,
    icon: "checkmark.circle.fill",
    tone: "text-purple-700 bg-purple-100",
    tab: "bg-purple-600",
    menuIconClass: "text-purple-600 group-data-highlighted:not-group-data-disabled:text-purple-700",
  },
} as const satisfies Record<TicketWorkspaceTab, { label: string; icon: string; tone: string; tab: string; menuIconClass: string }>;

export const highlight = (text: string, query: string): { text: string; match: boolean }[] => {
  const q = query.trim();
  if (!q) return [{ text, match: false }];
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.split(new RegExp(`(${escaped})`, "gi")).map((part, i) => ({ text: part, match: i % 2 === 1 }));
};

export const stripMarkdown = (text: string): string =>
  text
    .replace(MENTION_REGEX, "@$2")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`{1,3}[^`]*`{1,3}/g, (m) => m.replace(/`/g, "").trim())
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/(\*{1,2}|_{1,2})(.*?)\1/g, "$2")
    .replace(/^>\s+/gm, "")
    .replace(/\*+/g, "")
    .replace(/\n{2,}/g, " ")
    .replace(/\n/g, " ")
    .trim();

// Screen share runs over WebRTC, signalled on a private Realtime channel.
export const getScreenIceServers = () => $fetch<RTCIceServer[]>("/api/screen/ice-servers").catch(() => []);

export type ScreenDevice = "screen" | "mic" | "camera";
// Only the sharer has a screen to turn on and off; both sides have a mic and a camera.
export const SCREEN_DEVICES = [
  { id: "screen", icon: "i-heroicons-tv-solid", turnOn: "Ekranı paylaş", turnOff: "Ekranı kapat", sharerOnly: true },
  { id: "mic", icon: "i-heroicons-microphone-solid", turnOn: "Mikrofonu aç", turnOff: "Mikrofonu kapat", sharerOnly: false },
  { id: "camera", icon: "i-heroicons-video-camera-solid", turnOn: "Kamerayı aç", turnOff: "Kamerayı kapat", sharerOnly: false },
] as const;

// Which transceiver carries each device: the m-line order is the same on both ends (screen, mic, camera).
const SCREEN_LINES = { screen: ["video", 0], mic: ["audio", 0], camera: ["video", 1] } as const;

// One screen share session. The screen, mics and cameras each have a line opened up front, so any of them can
// come and go without renegotiating; turning the screen off keeps the call going on camera and mic.
export const screenPeer = (channel: ReturnType<ReturnType<typeof useSupabaseClient>["channel"]>, iceServers?: RTCIceServer[]) => {
  const pc = new RTCPeerConnection({ iceServers });
  const send = (event: string, payload: object = {}) => channel.send({ type: "broadcast", event, payload });
  const media = reactive({
    screen: null as MediaStream | null, // the sharer's screen, on the viewer's side
    voice: null as MediaStream | null, // the other side's mic
    face: null as MediaStream | null, // the other side's camera
    mine: { screen: false, mic: false, camera: false },
    theirs: { screen: true, mic: false, camera: false }, // a session starts with the sharer's screen
  });

  // ICE candidates can arrive before the offer or answer they belong to; they wait until it is applied.
  const held: RTCIceCandidateInit[] = [];
  const add = (candidate: RTCIceCandidateInit) => void pc.addIceCandidate(candidate).catch(() => {});
  pc.onicecandidate = ({ candidate }) => candidate && void send("ice", { candidate });
  channel.on("broadcast", { event: "ice" }, ({ payload }) => (pc.remoteDescription ? add(payload.candidate) : held.push(payload.candidate)));

  const setRemote = async (sdp: RTCSessionDescriptionInit) => {
    await pc.setRemoteDescription(sdp);
    held.splice(0).forEach(add);
  };

  const line = (device: ScreenDevice) => {
    const [kind, index] = SCREEN_LINES[device];
    return pc.getTransceivers().filter((t) => t.receiver.track.kind === kind)[index];
  };

  // Text stays sharp on a weak connection (frames drop instead of resolution), and the browser's own
  // "Stop sharing" button turns the screen off without ending the call.
  const prepareScreen = (track: MediaStreamTrack) => {
    track.contentHint = "detail";
    track.onended = () => media.mine.screen && void toggle("screen");
    return track;
  };
  // The sharer starts with the screen picked on accept.
  const addScreen = (track: MediaStreamTrack) => {
    pc.addTrack(prepareScreen(track));
    media.mine.screen = true;
  };

  // The sharer calls this after adding the screen; the viewer after applying the offer.
  const openDevices = () => {
    if (!line("mic")) pc.addTransceiver("audio");
    if (!line("camera")) pc.addTransceiver("video");
    line("mic")!.direction = line("camera")!.direction = "sendrecv";
  };

  pc.ontrack = ({ track, transceiver, streams }) => {
    const stream = streams[0] ?? new MediaStream([track]);
    if (transceiver === line("mic")) media.voice = stream;
    else if (transceiver === line("camera")) media.face = stream;
    else media.screen = stream;
  };
  channel.on("broadcast", { event: "devices" }, ({ payload }) => Object.assign(media.theirs, payload));

  const capture = (device: ScreenDevice) => {
    if (device === "screen") return navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 } });
    return navigator.mediaDevices.getUserMedia(device === "mic" ? { audio: true } : { video: true });
  };

  // One switch at a time per device, so a double click can't open a second one that never gets released.
  const switching = new Set<ScreenDevice>();
  const toggle = async (device: ScreenDevice) => {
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
      void send("devices", { ...media.mine });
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

  return { pc, send, setRemote, addScreen, openDevices, toggle, media, close };
};
