// Sample data behind the landing's working window: a made-up company, nothing here touches real data.
export const LANDING_PEOPLE = {
  // Picked colours instead of Avatar.vue's by-name palette, which would make three of the six the same cyan
  mehmet: { name: "Mehmet Öztürk", first: "Mehmet", bg: "bg-zinc-300", text: "text-zinc-700" },
  ayse: { name: "Ayşe Yılmaz", first: "Ayşe", bg: "bg-sky-300", text: "text-sky-700" },
  selin: { name: "Selin Aydın", first: "Selin", bg: "bg-orange-300", text: "text-orange-700" },
  zeynep: { name: "Zeynep Arslan", first: "Zeynep", bg: "bg-violet-300", text: "text-violet-700" },
  burak: { name: "Burak Demir", first: "Burak", bg: "bg-emerald-300", text: "text-emerald-700" },
  elif: { name: "Elif Kaya", first: "Elif", bg: "bg-rose-300", text: "text-rose-700" },
} as const;

export type LandingPerson = keyof typeof LANDING_PEOPLE;
export type LandingStatus = "open" | "in_progress" | "resolved";

export type LandingEntry =
  | { by: LandingPerson; when: string; views?: number; text: string; mention?: string; tail?: string; file?: string; approval?: boolean }
  | { actor: LandingPerson; when: string; status?: LandingStatus; before: string; strong: string; after: string };

const assign = (actor: LandingPerson, to: LandingPerson, suffix: string, when: string): LandingEntry => ({
  actor,
  when,
  before: "talebi",
  strong: LANDING_PEOPLE[to].name,
  after: `’${suffix} atadı`,
});
const setStatus = (actor: LandingPerson, status: LandingStatus, when: string): LandingEntry => ({
  actor,
  when,
  status,
  before: "durumu",
  strong: STATUS_META[status].label,
  after: " olarak güncelledi",
});

const OPENING = "Merhaba Selin Hanım, depo ekibinin sevkiyat için kullandığı telefon arızalandı. Yeni bir cihaz almamız gerekiyor. Üç teklifi ekte paylaşıyorum.";
const REVIEW = { text: "Teklifleri inceledim, ikinci seçenek uygun görünüyor.", mention: "@Mehmet Öztürk", tail: "onayınıza sunuyorum." };
const QUOTES = "Telefon teklifleri.pdf";

// The one ticket the Talepler section follows from opening to closing
export const LANDING_STORY: LandingEntry[] = [
  { by: "ayse", when: "Pazartesi 09:12", views: 3, text: OPENING, file: QUOTES },
  assign("ayse", "selin", "a", "09:13"),
  { by: "selin", when: "Çarşamba 10:42", views: 2, ...REVIEW },
  { by: "mehmet", when: "Perşembe 08:51", views: 2, text: "Onaylıyorum. Faturayı buraya ekleyin lütfen." },
  setStatus("selin", "resolved", "Perşembe 16:05"),
];

const landingTickets = () => [
  {
    id: 1041,
    group: "Onay bekliyor",
    alert: true,
    by: "ayse" as LandingPerson,
    status: "in_progress" as LandingStatus,
    unread: true,
    title: "Depo için telefon alımı",
    time: "1 gün",
    assignee: "mehmet" as LandingPerson,
    priority: "high" as TicketPriority,
    badge: "bubble.circle.fill",
    entries: [
      { by: "ayse", when: "3 gün önce", views: 3, text: OPENING, file: QUOTES },
      assign("ayse", "selin", "a", "3 gün önce"),
      { by: "selin", when: "1 gün önce", views: 2, ...REVIEW },
      assign("selin", "mehmet", "e", "1 gün önce"),
    ] as LandingEntry[],
  },
  {
    id: 1043,
    group: "Benim taleplerim",
    by: "mehmet" as LandingPerson,
    status: "open" as LandingStatus,
    title: "Kargo anlaşması yenileme",
    time: "35 gün",
    assignee: "burak" as LandingPerson,
    priority: "medium" as TicketPriority,
    entries: [
      { by: "mehmet", when: "5 hafta önce", views: 1, text: "Mevcut kargo anlaşmamız ay sonunda bitiyor. Burak Bey, yenileme koşullarını görüşebilir misiniz?" },
      assign("mehmet", "burak", "e", "5 hafta önce"),
    ] as LandingEntry[],
  },
  {
    id: 1045,
    group: "Benim taleplerim",
    by: "mehmet" as LandingPerson,
    status: "open" as LandingStatus,
    title: "Showroom kira artışı",
    time: "21 gün",
    assignee: "zeynep" as LandingPerson,
    priority: "medium" as TicketPriority,
    entries: [
      { by: "mehmet", when: "3 hafta önce", views: 1, text: "Mal sahibi kira artışı talebini iletti. Zeynep Hanım, sözleşmeyi kontrol edebilir misiniz?" },
      assign("mehmet", "zeynep", "a", "3 hafta önce"),
    ] as LandingEntry[],
  },
  {
    id: 1038,
    group: "Tamamladıklarım",
    by: "zeynep" as LandingPerson,
    status: "resolved" as LandingStatus,
    title: "Muhasebe kapanış belgeleri",
    time: "3 gün",
    assignee: "mehmet" as LandingPerson,
    priority: "medium" as TicketPriority,
    entries: [
      { by: "zeynep", when: "1 hafta önce", views: 2, text: "Ekim ayı kapanışı için belgeleri bu hafta tamamlayabilir miyiz?" },
      { by: "mehmet", when: "3 gün önce", views: 1, text: "Tüm belgeleri sisteme yükledim.", file: "Ekim kapanış.zip" },
      setStatus("mehmet", "resolved", "3 gün önce"),
    ] as LandingEntry[],
  },
  {
    id: 1047,
    group: "Ekibim",
    by: "elif" as LandingPerson,
    status: "open" as LandingStatus,
    title: "Kumaş tedarikçisi vade talebi",
    time: "09:15",
    assignee: "zeynep" as LandingPerson,
    priority: "medium" as TicketPriority,
    entries: [{ by: "elif", when: "1 saat önce", views: 1, text: "Tedarikçi 30 gün ek vade istiyor. Görüşünüzü rica ederim." }] as LandingEntry[],
  },
  {
    id: 1044,
    group: "Ekibim",
    by: "burak" as LandingPerson,
    status: "in_progress" as LandingStatus,
    title: "Mağaza açılış bütçesi",
    time: "1 gün",
    assignee: "selin" as LandingPerson,
    priority: "medium" as TicketPriority,
    badge: "clock.fill",
    entries: [
      { by: "burak", when: "4 gün önce", views: 3, text: "Yeni mağazanın açılış bütçesini netleştirmemiz gerekiyor." },
      { by: "selin", when: "1 gün önce", views: 2, text: "Revize tabloyu ekledim. Kalemleri kontrol eder misiniz?", file: "Açılış bütçesi.xlsx" },
      setStatus("selin", "in_progress", "1 gün önce"),
    ] as LandingEntry[],
  },
];

export const LANDING_CALL_MESSAGES = [
  { text: "Açılış bütçesine bakabilir miyiz?", mine: false, time: "10:58" },
  { text: "Tabii, görüşme başlatıyorum.", mine: true, time: "11:01" },
  { text: "Bütçe tablosunu açıyorum", mine: false, time: "11:02" },
];

const landingChats = () => [
  { with: "selin" as LandingPerson, last: "Bütçe tablosunu açıyorum", time: "11:02", messages: [...LANDING_CALL_MESSAGES] },
  {
    with: "ayse" as LandingPerson,
    last: "Tamamdır, teşekkürler.",
    time: "Dün",
    messages: [
      { text: "Fatura geldi mi?", mine: true, time: "16:44" },
      { text: "Yarın sabah gelecek, gelince talebe ekliyorum.", mine: false, time: "16:47" },
      { text: "Tamamdır, teşekkürler.", mine: true, time: "16:51" },
    ],
  },
  {
    with: "burak" as LandingPerson,
    last: "Toplantı 14:00’te",
    time: "Pzt",
    messages: [
      { text: "Kargo görüşmesi için müsait misiniz?", mine: false, time: "11:20" },
      { text: "Toplantı 14:00’te", mine: true, time: "11:32" },
    ],
  },
];

export const landingDemoState = () => ({
  pane: "tickets" as "tickets" | "messages" | "notes",
  ticketId: 1041,
  sheet: false,
  approved: false,
  query: "",
  chatWith: "selin" as LandingPerson,
  draft: "",
  message: "",
  reminded: {} as Record<string, boolean>,
  tickets: landingTickets(),
  chats: landingChats(),
});

export const landingPreview = (entry: LandingEntry) =>
  "by" in entry
    ? `${LANDING_PEOPLE[entry.by].first}: ${[entry.text, entry.mention, entry.tail].filter(Boolean).join(" ")}`
    : `${LANDING_PEOPLE[entry.actor].first} ${entry.before} ${entry.strong}${entry.after}`;

export const DESKTOP_BUILDS = {
  mac: { name: "Mac", href: "/downloads/mac", logo: "/apple-logo.svg", logoClass: "h-[0.8em] w-[0.65em]", note: "M serisi Mac’ler için", size: "124 MB" },
  win: { name: "Windows", href: "/downloads/win", logo: "/windows-logo.svg", logoClass: "size-[0.8em] align-[-0.04em]", note: "Windows 64 bit", size: "123 MB" },
};
export type DesktopBuild = (typeof DESKTOP_BUILDS)[keyof typeof DESKTOP_BUILDS];
// The visitor's own build first; anyone not on Windows sees Mac first
export const desktopBuilds = (platform: string) =>
  platform === "win" ? { mine: DESKTOP_BUILDS.win, other: DESKTOP_BUILDS.mac } : { mine: DESKTOP_BUILDS.mac, other: DESKTOP_BUILDS.win };

export const LANDING_VERSE = { label: "Eğer gerçekten inanmışsanız en üstün olan sizsiniz 3:139", to: "https://quran.com/ali-imran/139" };

// The company's page, linked from the footer and named in the home page's structured data
export const LANDING_LINKEDIN = "https://www.linkedin.com/company/arty-so";

// server: a server route rather than a page, so the router stays out of it. newTab: another site, marked with an arrow.
export type LandingFooterItem = { label: string; to: string; server?: boolean; newTab?: boolean };

export const LANDING_FOOTER_NAV: { title: string; links: LandingFooterItem[] }[] = [
  {
    title: "Ürün",
    links: [
      { label: "Talepler", to: "/talep-yonetimi" },
      { label: "Günlük özet", to: "/#ozet" },
      { label: "Mesaj ve görüşme", to: "/#konus" },
      { label: "Fiyatlandırma", to: "/#fiyat" },
      { label: "Changelog", to: "/changelog" },
      { label: "Giriş yap", to: "/login" },
    ],
  },
  {
    title: "İndir",
    links: [
      { label: "Mac", to: DESKTOP_BUILDS.mac.href, server: true },
      { label: "Windows", to: DESKTOP_BUILDS.win.href, server: true },
    ],
  },
  {
    title: "Şirket",
    links: [
      { label: "Hikayemiz", to: "/story" },
      { label: "SSS", to: "/faq" },
      { label: "LinkedIn", to: LANDING_LINKEDIN, newTab: true },
    ],
  },
  {
    title: "Yasal",
    links: [
      { label: "Kullanım Koşulları", to: "/terms" },
      { label: "Gizlilik Politikası", to: "/privacy" },
      { label: "İade Politikası", to: "/refund" },
    ],
  },
];

// Arrow keys along a tablist move the selection, the way native tabs do
export const moveLandingTab = (event: KeyboardEvent) => {
  const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
  if (!step) return;
  const tabs = [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="tab"]')];
  const next = tabs[(tabs.indexOf(event.target as HTMLElement) + step + tabs.length) % tabs.length]!;
  event.preventDefault();
  next.focus();
  next.click();
};
