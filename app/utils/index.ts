// icon: a UiSystemIcon name, drawn with weight="bold" (the dot and the alert share one size).
export const PRIORITY_META = {
  low: {
    label: TICKET_PRIORITY_LABELS.low,
    icon: "circle.fill",
    tone: "text-zinc-700 ring ring-inset ring-zinc-600 bg-zinc-200",
    menuIconClass: "text-zinc-400 group-data-highlighted:not-group-data-disabled:text-zinc-600",
  },
  medium: {
    label: TICKET_PRIORITY_LABELS.medium,
    icon: "circle.fill",
    tone: "text-sky-700 ring ring-inset ring-sky-600 bg-sky-200",
    menuIconClass: "text-sky-500 group-data-highlighted:not-group-data-disabled:text-sky-600",
  },
  high: {
    label: TICKET_PRIORITY_LABELS.high,
    icon: "circle.fill",
    tone: "text-orange-700 ring ring-inset ring-orange-600 bg-orange-200",
    menuIconClass: "text-orange-500 group-data-highlighted:not-group-data-disabled:text-orange-600",
  },
  urgent: {
    label: TICKET_PRIORITY_LABELS.urgent,
    icon: "exclamationmark.circle.fill",
    tone: "text-red-600 ring ring-inset ring-red-300 bg-red-50",
    menuIconClass: "text-red-600 group-data-highlighted:not-group-data-disabled:text-red-700",
  },
} as const satisfies Record<TicketPriority, { label: string; icon: string; tone: string; menuIconClass: string }>;

// The priorities as select menu items: the new ticket form's and the ticket's priority chip.
export const PRIORITY_ITEMS = Object.entries(PRIORITY_META).map(([value, meta]) => ({
  value,
  label: meta.label,
  icon: meta.icon,
  ui: { itemLeadingIcon: meta.menuIconClass },
}));

export const STATUS_META = {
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
} as const satisfies Record<TicketStatus, { label: string; icon: string; tone: string; tab: string; menuIconClass: string }>;

// A ticket property's chip (status, assignee, priority, files): a 32px pill whose glyph, 8px in (an avatar 6px), sits
// concentric with its end. The detail opens a menu from it; the landing shows it as it is.
export const TICKET_CHIP = "inline-flex h-8 items-center gap-1.5 rounded-full bg-white ps-2 pe-2.5 text-sm/5 font-medium ring ring-black/10 ring-inset";

// The chip as a button: a menu's in the detail, or a status step in the comment box. Hover has no transition; a press
// scales.
export const TICKET_CHIP_BUTTON = `${TICKET_CHIP} cursor-pointer shadow-none hover:bg-zinc-100 aria-expanded:bg-zinc-100 transition-transform active:scale-97`;

export const highlight = (text: string, query: string): { text: string; match: boolean }[] => {
  const q = query.trim();
  if (!q) return [{ text, match: false }];
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.split(new RegExp(`(${escaped})`, "gi")).map((part, i) => ({ text: part, match: i % 2 === 1 }));
};

export const stripMarkdown = (text: string): string =>
  text
    .replace(MENTION_REGEX, "@$2")
    .replace(IMAGE_REGEX, imageText)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`{1,3}[^`]*`{1,3}/g, (m) => m.replace(/`/g, "").trim())
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/(\*{1,2}|_{1,2})(.*?)\1/g, "$2")
    .replace(/^>\s+/gm, "")
    .replace(/\*+/g, "")
    .replace(/\n{2,}/g, " ")
    .replace(/\n/g, " ")
    .replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, "$1")
    .trim();

// The brand's lit tiles, centre outwards: the diamond in the app icon, the login panel and the landing.
export const BRAND_TILES = ["#f4f8fb", "#4dabf7", "#0d79d0", "#09599b"];

// Pro's price per seat per month, in dollars
export const PLAN_PRICE = { monthly: 8.9, yearly: 6.9 } as const;

// A price as Arty writes it, on the public pages and in billing: $6.90
export const formatUsd = (value: number) => `$${value.toFixed(2)}`;

// A failed request in a toast: what the API said went wrong (createError's statusMessage, $fetch's data), else the
// error's own message, else `fallback`
export const pushError = (error: unknown, fallback = "Bir hata oluştu.") => {
  const e = error as { data?: { statusMessage?: string; message?: string }; statusMessage?: string; message?: string } | null;
  push.error(e?.data?.statusMessage || e?.data?.message || e?.statusMessage || e?.message || fallback);
};

// Seconds left as Arty counts them down: 1:05 (the login link's resend wait, the screen control video's time left)
export const formatCountdown = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// The keys that open the desktop app's quick ticket window (QUICK_TICKET_SHORTCUT in electron/main.cjs), as each OS writes them
export const QUICK_TICKET_SHORTCUT = { mac: "⌃⌥Space", win: "Ctrl+Alt+Space" } as const;
