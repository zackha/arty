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

// ICE candidates can arrive before the offer or answer they belong to; they wait until it is applied.
export const screenPeer = (channel: ReturnType<ReturnType<typeof useSupabaseClient>["channel"]>, iceServers?: RTCIceServer[]) => {
  const pc = new RTCPeerConnection({ iceServers });
  const held: RTCIceCandidateInit[] = [];
  const add = (candidate: RTCIceCandidateInit) => void pc.addIceCandidate(candidate).catch(() => {});
  const send = (event: string, payload: object = {}) => channel.send({ type: "broadcast", event, payload });

  pc.onicecandidate = ({ candidate }) => candidate && void send("ice", { candidate });
  channel.on("broadcast", { event: "ice" }, ({ payload }) => (pc.remoteDescription ? add(payload.candidate) : held.push(payload.candidate)));

  const setRemote = async (sdp: RTCSessionDescriptionInit) => {
    await pc.setRemoteDescription(sdp);
    held.splice(0).forEach(add);
  };
  return { pc, send, setRemote };
};
