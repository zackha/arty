export const PRIORITY_META = {
  low: {
    label: "Düşük",
    icon: "i-akar-icons-circle-fill",
    tone: "text-white bg-slate-600",
    tab: "text-slate-700 bg-slate-700",
    menuIconClass: "text-zinc-400 group-data-highlighted:not-group-data-disabled:text-zinc-600",
  },
  medium: {
    label: "Normal",
    icon: "i-akar-icons-circle-fill",
    tone: "text-white bg-blue-600",
    tab: "text-blue-700 bg-blue-700",
    menuIconClass: "text-sky-500 group-data-highlighted:not-group-data-disabled:text-sky-600",
  },
  high: {
    label: "Yüksek",
    icon: "i-akar-icons-circle-fill",
    tone: "text-white bg-orange-600",
    tab: "text-orange-700 bg-orange-700",
    menuIconClass: "text-amber-500 group-data-highlighted:not-group-data-disabled:text-amber-600",
  },
  urgent: {
    label: "Acil",
    icon: "i-akar-icons-circle-alert-fill",
    tone: "text-white bg-red-600",
    tab: "text-red-700 bg-red-700",
    menuIconClass: "text-red-500 group-data-highlighted:not-group-data-disabled:text-red-600",
  },
} as const satisfies Record<TicketPriority, { label: string; icon: string; tone: string; tab: string; menuIconClass: string }>;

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
    tone: "text-amber-600 bg-amber-100",
    tab: "bg-amber-600",
    menuIconClass: "text-amber-500 group-data-highlighted:not-group-data-disabled:text-amber-600",
  },
  resolved: {
    label: "Tamamlandı",
    icon: "checkmark.circle",
    tone: "text-blue-700 bg-blue-100",
    tab: "bg-blue-600",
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
