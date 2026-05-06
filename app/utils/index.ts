export const PRIORITY_META = {
  low: {
    label: "Düşük",
    icon: "i-akar-icons-circle-fill",
    tone: "text-zinc-700 ring ring-inset ring-zinc-600 bg-zinc-200",
    menuIconClass: "text-zinc-400 group-data-highlighted:not-group-data-disabled:text-zinc-600",
  },
  medium: {
    label: "Normal",
    icon: "i-akar-icons-circle-fill",
    tone: "text-sky-700 ring ring-inset ring-sky-600 bg-sky-200",
    menuIconClass: "text-sky-500 group-data-highlighted:not-group-data-disabled:text-sky-600",
  },
  high: {
    label: "Yüksek",
    icon: "i-akar-icons-circle-fill",
    tone: "text-orange-700 ring ring-inset ring-orange-600 bg-orange-200",
    menuIconClass: "text-orange-500 group-data-highlighted:not-group-data-disabled:text-orange-600",
  },
  urgent: {
    label: "Acil",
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
    label: "Açık",
    icon: "smallcircle.filled.circle",
    tone: "text-green-700 bg-green-100",
    tab: "bg-green-600",
    menuIconClass: "text-green-600 group-data-highlighted:not-group-data-disabled:text-green-700",
  },
  in_progress: {
    label: "İşleniyor",
    icon: "clock.fill",
    tone: "text-amber-500 bg-amber-100",
    tab: "bg-orange-500",
    menuIconClass: "text-amber-500 group-data-highlighted:not-group-data-disabled:text-amber-600",
  },
  resolved: {
    label: "Tamamlandı",
    icon: "checkmark.circle.fill",
    tone: "text-blue-500 bg-blue-100",
    tab: "bg-blue-500",
    menuIconClass: "text-blue-600 group-data-highlighted:not-group-data-disabled:text-blue-700",
  },
  closed: {
    label: "Kapalı",
    icon: "checkmark.circle.fill",
    tone: "text-purple-700 bg-purple-100",
    tab: "bg-purple-600",
    menuIconClass: "text-purple-600 group-data-highlighted:not-group-data-disabled:text-purple-700",
  },
} as const satisfies Record<TicketWorkspaceTab, { label: string; icon: string; tone: string; tab: string; menuIconClass: string }>;

export const stripMarkdown = (text: string): string =>
  text
    .replace(/\[@ id="[^"]*" label="([^"]*)"\]/g, "@$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`{1,3}[^`]*`{1,3}/g, (m) => m.replace(/`/g, "").trim())
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/(\*{1,2}|_{1,2})(.*?)\1/g, "$2")
    .replace(/^>\s+/gm, "")
    .replace(/\*+/g, "")
    .replace(/\n{2,}/g, " ")
    .replace(/\n/g, " ")
    .trim();
