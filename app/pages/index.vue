<script setup lang="ts">
type Tab = "all" | "open" | "in_progress" | "resolved" | "closed";
type Priority = "low" | "medium" | "high" | "urgent";

const user = useSupabaseUser();
const supabase = useSupabaseClient();
useSeoMeta({
  title: () => (user.value ? "Raysdesk" : "Raysdesk | Modern Talep Yönetimi"),
  description: "Raysdesk ile talepleri tek merkezde topla, önceliklendir ve ekip içinde net bir akışla yönet.",
});
const { tickets, selectedId, detail, setSelectedId, useTicketsList, useTicketDetail } = useTickets();
const route = useRoute();
const router = useRouter();

/* ---------------- list ---------------- */
const { pending: listPending } = useTicketsList();

const routeTicketId = computed(() => {
  const raw = route.query.ticket;
  if (!raw) return null;
  return String(Array.isArray(raw) ? raw[0] : raw);
});

if (selectedId.value !== routeTicketId.value) {
  setSelectedId(routeTicketId.value);
}

const { pending: ticketPending } = useTicketDetail();

watch(routeTicketId, (id) => {
  if (selectedId.value === id) return;
  setSelectedId(id);
});

const selectTicket = (id: string | number) => {
  const next = String(id);
  if (selectedId.value !== next) setSelectedId(next);
  if (routeTicketId.value === next) return;
  router.replace({ query: { ...route.query, ticket: next } });
};

/* ---------------- helpers ---------------- */
const PRIORITY_LABEL: Record<Priority, string> = { low: "Düşük", medium: "Normal", high: "Yüksek", urgent: "Acil" };
const PRIORITY_ORDER: Priority[] = ["low", "medium", "high", "urgent"];

const labelPriority = (v: string) => PRIORITY_LABEL[v as Priority] ?? v;
const STATUS_LABEL: Record<Tab, string> = {
  all: "Tüm talepler",
  open: "Açık",
  in_progress: "İşleniyor",
  resolved: "Tamamlandı",
  closed: "Kapalı",
};
const STATUS_KEYS: Tab[] = ["open", "in_progress", "resolved", "closed"];
const avatarUrl = (p?: string | null) => (p ? supabase.storage.from("user-avatars").getPublicUrl(p).data.publicUrl : "");

const prPill = (p: Priority) =>
  p === "urgent"
    ? "border-red-500 bg-red-200 text-red-700"
    : p === "high"
      ? "border-orange-500 bg-orange-200 text-orange-700"
      : p === "medium"
        ? "border-blue-500 bg-blue-200 text-blue-700"
        : "border-slate-500 bg-slate-200 text-slate-700";

const stDot = (s: string) => (s === "open" ? "bg-green-600" : s === "in_progress" ? "bg-yellow-600" : s === "resolved" ? "bg-blue-600" : "bg-purple-600");
const stIcon = (s: string) =>
  s === "closed" ? "i-akar-icons-check" : s === "in_progress" ? "i-akar-icons-bell" : s === "resolved" ? "i-akar-icons-triangle-right-fill" : "i-akar-icons-radio";
const tabIcon = (s: Tab) => (s === "all" ? "i-akar-icons-inbox" : stIcon(s));
const tabBg = (s: Tab) =>
  s === "all" ? "bg-zinc-600" : s === "open" ? "bg-green-600" : s === "in_progress" ? "bg-yellow-600" : s === "resolved" ? "bg-blue-600" : "bg-purple-600";

/* ---------------- filters ---------------- */
const tab = ref<Tab | null>("all");
const pr = ref<Priority | "">("");
const q = ref("");
const mineOnly = ref(false);
const hasFilters = computed(() => Boolean(pr.value) || mineOnly.value);
const clearFilters = () => {
  pr.value = "";
  mineOnly.value = false;
};

const base = computed(() => {
  const s = q.value.trim().toLowerCase();
  const xs = pr.value ? tickets.value.filter((t) => t.priority === pr.value) : tickets.value;
  const ys = mineOnly.value ? xs.filter((t) => t.created_by === user.value?.sub) : xs;
  if (!s) return ys;
  return ys.filter((t) => {
    const u = t?.created_by_user;
    return `${t?.title ?? ""} ${t?.description ?? ""} ${u?.first_name ?? ""} ${u?.last_name ?? ""} ${u?.email ?? ""}`.toLowerCase().includes(s);
  });
});

const tabs = computed(() =>
  ["all", ...STATUS_KEYS].map((k) => ({
    k: k as Tab,
    label: STATUS_LABEL[k as Tab],
  })),
);

const priorities = computed(() => {
  const s = new Set<Priority>();
  for (const t of tickets.value) if (PRIORITY_ORDER.includes(t.priority as Priority)) s.add(t.priority as Priority);
  return PRIORITY_ORDER.filter((p) => s.has(p));
});

const filteredTickets = computed(() => {
  if (!tab.value) return base.value;
  if (tab.value === "all") return q.value.trim() ? base.value : base.value.filter((t) => t.status !== "closed");
  return base.value.filter((t) => t.status === tab.value);
});

const landingCapabilities = [
  {
    icon: "i-akar-icons-paper-airplane",
    title: "Merkezi Talep Yönetimi",
    description: "Tüm talepleri tek merkezde yönetin, süreci baştan sona görünür kılın.",
  },
  {
    icon: "i-akar-icons-circle-check",
    title: "Durum ve Öncelik Kontrolü",
    description: "Kritik işleri öne çıkarın, süreçleri kontrollü ve planlı ilerletin.",
  },
  {
    icon: "i-akar-icons-share-arrow",
    title: "Gerçek Zamanlı İşbirliği",
    description: "Ekip içi iletişimi hızlandırın ve karar süreçlerini netleştirin.",
  },
  {
    icon: "i-akar-icons-file",
    title: "Bağlamlı Zaman Akışı",
    description: "Dosyalar ve geçmiş adımlarla sürecin tamamını tek ekranda izleyin.",
  },
  {
    icon: "i-akar-icons-people-group",
    title: "Rol Bazlı Yetkilendirme",
    description: "Erişim ve sorumlulukları netleştirerek ekip koordinasyonunu güçlendirin.",
  },
  {
    icon: "i-akar-icons-fork-right",
    title: "Çoklu Organizasyon Yapısı",
    description: "Farklı ekip ve projeleri tek sistem içinde düzenli şekilde yönetin.",
  },
  {
    icon: "i-akar-icons-chat-dots",
    title: "Entegre İletişim",
    description: "Anlık mesajlaşma ile bilgi akışını hızlandırın ve bağlam kaybını önleyin.",
  },
];
</script>

<template>
  <section v-if="!user" class="mx-auto max-w-3xl px-6 py-16 text-zinc-900">
    <!-- Header -->
    <header class="text-center">
      <div class="inline-flex items-center">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="size-9">
          <!-- Şirket verimliliğinin yükselişini temsil eden logo -->
          <g fill="none" fill-rule="evenodd">
            <path
              d="m12.594 23.258l-.012.002l-.071.035l-.02.004l-.014-.004l-.071-.036q-.016-.004-.024.006l-.004.01l-.017.428l.005.02l.01.013l.104.074l.015.004l.012-.004l.104-.074l.012-.016l.004-.017l-.017-.427q-.004-.016-.016-.018m.264-.113l-.014.002l-.184.093l-.01.01l-.003.011l.018.43l.005.012l.008.008l.201.092q.019.005.029-.008l.004-.014l-.034-.614q-.005-.019-.02-.022m-.715.002a.02.02 0 0 0-.027.006l-.006.014l-.034.614q.001.018.017.024l.015-.002l.201-.093l.01-.008l.003-.011l.018-.43l-.003-.012l-.01-.01z"
            />
            <path
              fill="currentColor"
              d="M20 3a2 2 0 0 1 1.995 1.85L22 5v14a2 2 0 0 1-1.85 1.995L20 21H4a2 2 0 0 1-1.995-1.85L2 19v-5a2 2 0 0 1 1.85-1.995L4 12h4v-2a2 2 0 0 1 1.85-1.995L10 8h4V5a2 2 0 0 1 1.85-1.995L16 3zm0 2h-4v14h4zm-6 5h-4v9h4zm-6 4H4v5h4z"
            />
          </g>
        </svg>
      </div>

      <h1 class="mt-4 text-2xl font-semibold tracking-tight">Hızlı süreçler, ölçülebilir sonuçlar</h1>

      <p class="mt-2 text-sm text-black/60">
        Ekip operasyonlarını düzenleyin, süreçleri hızlandırın, sonuçları netleştirin. Tüm talep ve proje akışlarını tek merkezden yönetin, öncelikleri netleştirin ve ekip
        verimliliğini artırın. İş süreçlerini daha düzenli, hızlı ve ölçülebilir hale getirin; ilerlemeyi şeffaf şekilde takip edin.
      </p>

      <div class="mt-6 flex items-center justify-center gap-3">
        <NuxtLink
          to="/login"
          class="inline-flex rounded-full bg-zinc-900 px-4 py-2 font-medium text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]"
        >
          Giriş Yap
        </NuxtLink>
        <NuxtLink
          to="/"
          class="inline-flex rounded-full border border-zinc-300 bg-white px-4 py-2 font-medium text-zinc-900 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-100 active:translate-y-0 active:scale-[0.99]"
        >
          İndir
        </NuxtLink>
      </div>
    </header>

    <!-- Product Preview -->
    <main class="mt-12 space-y-12">
      <div
        class="group relative overflow-hidden rounded-2xl shadow-lg transition-all duration-500 ease-out hover:-translate-y-1 hover:shadow-2xl hover:shadow-zinc-900/10 transform-gpu"
        style="aspect-ratio: 5 / 3; transition-delay: 160ms"
      >
        <!-- Background (Light) -->
        <img
          src="https://s3.sql.studio/website/aqua.webp"
          alt=""
          aria-hidden="true"
          class="absolute inset-0 block h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />

        <!-- Blur + Ring Layer -->
        <div class="absolute inset-0 size-full ring-1 ring-inset ring-white rounded-xl blur-xs"></div>
        <div class="absolute inset-0 size-full ring-1 ring-inset ring-white/40 ring-foreground/10 rounded-2xl"></div>

        <!-- Screenshot (Light) -->
        <img
          src="https://s3.sql.studio/website/app.webp"
          alt="Raysdesk uygulama arayüzü"
          class="relative block w-full transition-transform duration-700 ease-out group-hover:scale-[1.015]"
        />
      </div>

      <!-- Özellikler -->
      <section id="özellikler" class="mt-12">
        <ul class="mx-auto max-w-xl space-y-6">
          <li v-for="item in landingCapabilities" :key="item.title" class="flex items-start gap-4">
            <UIcon :name="item.icon" class="size-4.5" aria-hidden="true" />
            <div>
              <h3 class="text-sm font-semibold">
                {{ item.title }}
              </h3>
              <p class="mt-1 text-black/60">
                {{ item.description }}
              </p>
            </div>
          </li>
        </ul>
      </section>

      <!-- Fiyatlandırma -->
      <section id="fiyatlandırma" class="grid gap-5 md:grid-cols-2 mt-14">
        <!-- Ücretsiz Plan -->
        <article class="rounded-2xl border bg-white/30 border-black/15 p-6">
          <h3 class="text-base font-semibold">Ücretsiz</h3>

          <p class="mt-3 text-xl font-semibold">
            $0
            <small class="ml-1 text-xs font-normal text-black/50"> / her zaman </small>
          </p>

          <p class="mt-3 text-black/60">Temel ticket operasyonu ve ekip içi iletişim için başlangıç planı.</p>

          <ul class="mt-4 space-y-1 pl-4 list-disc">
            <li>200 Talep oluşturma</li>
            <li>Durum ve öncelik yönetimi</li>
            <li>Yorumlar ve talep zaman akışı</li>
            <li>Rol bazlı ekip yönetimi</li>
            <li>5 kullanıcı</li>
            <li>1 organizasyon</li>
          </ul>

          <NuxtLink
            to="/login"
            class="mt-6 inline-flex rounded-full bg-zinc-900 px-4 py-2 font-medium text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]"
          >
            Başla
          </NuxtLink>
        </article>

        <!-- Pro Plan -->
        <article class="rounded-2xl border bg-white/30 border-black/15 p-6">
          <h3 class="text-base font-semibold">Pro</h3>

          <p class="mt-3 text-xl font-semibold">
            $3
            <small class="ml-1 text-xs font-normal text-black/50"> Kullanıcı başına / aylık </small>
          </p>

          <p class="mt-3 text-black/60">Büyüyen ekipler için ölçeklenmiş destek ve gelişmiş kullanım.</p>

          <ul class="mt-4 space-y-1 pl-4 list-disc">
            <li>Ücretsiz plandaki tüm özellikler</li>
            <li>Sınırsız dosya ekleri</li>
            <li>DM ve grup mesajlaşması</li>
            <li>Öncelikli destek</li>
            <li>Yeni premium özelliklere erken erişim</li>
            <li>Sınırsız kullanıcı</li>
            <li>Sınırsız organizasyon</li>
          </ul>

          <NuxtLink
            to="/login"
            class="mt-6 inline-flex rounded-full bg-zinc-900 px-4 py-2 font-medium text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]"
          >
            Pro'ya Geç
          </NuxtLink>
        </article>
      </section>
    </main>

    <!-- Footer -->
    <footer class="mt-16 text-center">
      <nav class="flex flex-wrap items-center justify-center gap-4 text-zinc-600">
        <a href="#özellikler" class="underline-offset-4 decoration-transparent transition-all duration-200 hover:text-zinc-900 hover:underline hover:decoration-current">
          Özellikler
        </a>
        <a href="#fiyatlandırma" class="underline-offset-4 decoration-transparent transition-all duration-200 hover:text-zinc-900 hover:underline hover:decoration-current">
          Fiyatlandırma
        </a>
        <a href="#" class="underline-offset-4 decoration-transparent transition-all duration-200 hover:text-zinc-900 hover:underline hover:decoration-current"> Changelog </a>
      </nav>

      <p class="mt-4 text-[11px] text-zinc-500">© {{ new Date().getFullYear() }} rA9 — Ekip verimliliği için temiz bir sistem</p>
    </footer>
  </section>

  <section v-else class="flex h-screen m-3 ml-0 border border-black/15 overflow-hidden rounded-2xl">
    <Transition name="page" mode="out-in">
      <div v-if="listPending" class="flex items-center justify-center w-full">Yükleniyor...</div>
      <div v-else-if="!tickets.length" class="flex items-center justify-center w-full">Henüz talep yok</div>
      <div v-else class="flex h-full w-full">
        <!-- LEFT -->
        <aside class="w-80 flex flex-col border-r overflow-auto border-black/15">
          <div class="p-3 space-y-3 flex flex-col">
            <!-- Top Bar -->
            <div class="flex space-x-2">
              <UInput
                v-model="q"
                placeholder="Talep ara…"
                class="border border-black/15 w-full rounded-full"
                :ui="{ trailing: 'pe-1', leadingIcon: 'size-3', base: 'mt-0.5 py-1' }"
                icon="i-akar-icons-search"
                size="sm"
                variant="none"
              >
                <template v-if="q" #trailing>
                  <UButton color="neutral" variant="link" size="xs" icon="i-akar-icons-x-small" aria-label="Clear input" @click="q = ''" />
                </template>
              </UInput>
              <div class="relative">
                <UPopover :content="{ side: 'bottom', align: 'end', sideOffset: 6 }">
                  <button
                    type="button"
                    class="border border-black/15 size-7 shrink-0 rounded-full inline-flex items-center justify-center text-black/30 hover:bg-emerald-600 hover:text-white cursor-pointer transition"
                    :class="hasFilters ? 'bg-emerald-600 text-white' : ''"
                  >
                    <UIcon name="i-akar-icons-settings-horizontal" class="size-4" />
                  </button>

                  <template #content>
                    <div class="min-w-44 space-y-2 p-2">
                      <div class="flex items-center justify-between px-1">
                        <span class="text-[10px] uppercase tracking-wide text-black/40">Öncelik</span>
                        <select v-model="pr" class="text-[11px] border border-black/10 rounded px-1.5 py-0.5">
                          <option value="">Hepsi</option>
                          <option v-for="p in priorities" :key="p" :value="p">{{ labelPriority(p) }}</option>
                        </select>
                      </div>

                      <label class="flex items-center justify-between px-2 py-1 cursor-pointer">
                        <span class="text-[11px]">Benim taleplerim</span>
                        <USwitch v-model="mineOnly" size="xs" />
                      </label>
                    </div>
                  </template>
                </UPopover>

                <button
                  v-if="hasFilters"
                  type="button"
                  class="absolute -right-1 -top-1 inline-flex items-center justify-center rounded-full text-red-600 bg-white hover:text-red-400"
                  @click="clearFilters"
                >
                  <UIcon name="i-akar-icons-circle-x-fill" class="size-3" />
                </button>
              </div>
            </div>

            <div class="flex space-x-2">
              <!--Tabs-->
              <button
                v-for="x in tabs"
                :key="x.k"
                type="button"
                class="status-tab px-1.5 py-1.25 border border-black/5 rounded-full inline-flex items-center justify-center cursor-pointer duration-200"
                :class="`${tabBg(x.k)} ${tab === x.k ? 'is-active' : ''}`"
                @click="tab = tab === x.k ? null : x.k"
              >
                <span class="inline-flex items-center text-white">
                  <UIcon :name="tabIcon(x.k)" class="size-3.5" />
                  <span class="tab-label"
                    ><span class="px-1.25 pr-0.5 flex relative top-px">{{ x.label }}</span></span
                  >
                </span>
              </button>
            </div>
          </div>

          <!-- Ticket List -->
          <TransitionGroup name="shrink" tag="div" class="flex flex-col relative">
            <button
              v-for="t in filteredTickets"
              :key="t.id"
              type="button"
              class="p-3 border-t last:border-b border-black/15 hover:bg-black/5 transition flex gap-2.5 text-left"
              :class="String(selectedId ?? '') === String(t.id) ? 'bg-black/5' : ''"
              @click="!t.__creating && selectTicket(t.id)"
            >
              <div class="size-4 text-white rounded-full flex shrink-0 items-center justify-center" :class="stDot(t.status)">
                <UIcon :name="stIcon(t.status)" class="size-2.5" />
              </div>

              <div class="flex flex-col space-y-2 flex-1 min-w-0">
                <div class="flex items-start justify-between gap-2">
                  <span v-if="!t.__creating" class="line-clamp-2 min-w-0">{{ t.title }}</span>
                  <div v-else class="flex flex-1 flex-col gap-1">
                    <span class="h-3.5 w-full rounded bg-black/10 animate-pulse"></span>
                    <span class="h-3.5 w-1/2 rounded bg-black/10 animate-pulse"></span>
                  </div>
                  <span class="inline-flex items-center px-1 text-[9px] rounded-full border shrink-0" :class="prPill(t.priority)">
                    <span class="tracking-wide font-semibold top-px relative">{{ labelPriority(t.priority) }}</span>
                  </span>
                </div>

                <div class="flex items-center justify-between gap-4 text-black/50">
                  <div class="flex items-center gap-2 whitespace-nowrap">
                    <UAvatar
                      :src="avatarUrl(t.created_by_user?.avatar_path)"
                      :alt="`${t.created_by_user?.first_name} ${t.created_by_user?.last_name}`"
                      size="3xs"
                      class="border border-black/5 shrink-0"
                    />
                    <div class="text-[11px] top-px relative">{{ t.created_by_user?.first_name }} {{ t.created_by_user?.last_name }}</div>
                    <span class="text-[7px] top-px relative">●</span>
                    <NuxtTime class="text-[11px] top-px relative" locale="tr-TR" :datetime="t.created_at" relative />
                  </div>

                  <div class="flex items-center gap-1.5">
                    <div v-if="t.comment_count > 0" class="inline-flex items-center gap-1">
                      <UIcon name="i-akar-icons-chat-bubble" class="size-2.5" />
                      <span class="text-[11px] mt-0.5">{{ t.comment_count }}</span>
                    </div>
                    <div v-if="t.attachment_count > 0" class="inline-flex items-center gap-1">
                      <UIcon name="i-akar-icons-attach" class="size-2.5" />
                      <span class="text-[11px] mt-0.5">{{ t.attachment_count }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </button>
          </TransitionGroup>
        </aside>

        <!-- RIGHT -->
        <TicketDetailPanel :pending="ticketPending" :ticket="detail" />
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.shrink-move,
.shrink-enter-active,
.shrink-leave-active {
  transition: all 0.5s cubic-bezier(0.55, 0, 0.1, 1);
}
.shrink-enter-from,
.shrink-leave-to {
  opacity: 0;
  transform: scale(0.75) translateY(25%);
}
.shrink-leave-active {
  position: absolute;
}
.status-tab .tab-label {
  max-width: 0;
  opacity: 0;
  overflow: hidden;
  white-space: nowrap;
  transition:
    max-width 0.25s ease,
    opacity 0.2s ease,
    margin-left 0.25s ease;
}
.status-tab.is-active .tab-label {
  max-width: 120px;
  opacity: 1;
}
</style>
