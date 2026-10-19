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

export type ScreenDevice = "mic" | "camera";
export const SCREEN_DEVICES = [
  { id: "mic", icon: "i-akar-icons-microphone", turnOn: "Mikrofonu aç", turnOff: "Mikrofonu kapat" },
  { id: "camera", icon: "i-akar-icons-video", turnOn: "Kamerayı aç", turnOff: "Kamerayı kapat" },
] as const;

// One screen share session. Besides the screen, both sides can turn on their mic and camera: those lines are
// opened up front so they come and go without renegotiating, in the same order on both ends (screen, mic, camera).
export const screenPeer = (channel: ReturnType<ReturnType<typeof useSupabaseClient>["channel"]>, iceServers?: RTCIceServer[]) => {
  const pc = new RTCPeerConnection({ iceServers });
  const send = (event: string, payload: object = {}) => channel.send({ type: "broadcast", event, payload });
  const media = reactive({
    screen: null as MediaStream | null,
    voice: null as MediaStream | null, // the other side's mic
    face: null as MediaStream | null, // the other side's camera
    mine: { mic: false, camera: false },
    theirs: { mic: false, camera: false },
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

  const line = (device: ScreenDevice) => pc.getTransceivers().filter((t) => t.receiver.track.kind === (device === "mic" ? "audio" : "video"))[device === "mic" ? 0 : 1];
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

  // One switch at a time per device, so a double click can't open a second mic or camera that never gets released.
  const switching = new Set<ScreenDevice>();
  const toggle = async (device: ScreenDevice) => {
    if (switching.has(device)) return;
    switching.add(device);
    const on = !media.mine[device];
    try {
      line(device)?.sender.track?.stop();
      const track = on ? (await navigator.mediaDevices.getUserMedia(device === "mic" ? { audio: true } : { video: true })).getTracks()[0]! : null;
      if (pc.signalingState === "closed") return track?.stop();
      await line(device)?.sender.replaceTrack(track);
      media.mine[device] = on;
      void send("devices", { ...media.mine });
    } catch {
      push.error(device === "mic" ? "Mikrofona erişilemedi." : "Kameraya erişilemedi.");
    } finally {
      switching.delete(device);
    }
  };

  const close = () => {
    pc.getSenders().forEach((sender) => sender.track?.stop());
    pc.close();
  };

  return { pc, send, setRemote, openDevices, toggle, media, close };
};
