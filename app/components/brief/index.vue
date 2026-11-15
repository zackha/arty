<script setup lang="ts">
// The daily brief's pane: what is expected of the person, what is stuck, the calendar. Rows open in place; every
// button can be taken back for a few seconds, until the pane is left.
useAppTitle("Günlük özet");

const { data, enabled, expected, done, stuck, toast, act, undo, flush, openTicket, nameOf } = useDailyBrief();
const pane = useState("pane");
const { platform } = useDesktopPlatform();
const undoKey = platform === "mac" ? "⌘Z" : "Ctrl+Z";

// A group shows its first rows; "Tümü" isn't worth it for hiding a single one
const FIRST = 4;
const all = ref(new Set<string>());
const firsts = <T,>(key: string, rows: T[]) => (rows.length > FIRST + 1 && !all.value.has(key) ? rows.slice(0, FIRST) : rows);
const folded = (key: string, rows: unknown[]) => rows.length > FIRST + 1 && !all.value.has(key);
const showAll = (key: string) => (all.value = new Set([...all.value, key]));

const openKey = ref<string | null>(null);
const toggle = (key: string) => (openKey.value = openKey.value === key ? null : key);

const today = computed(() => data.value?.today ?? localToday());
const calendar = computed(() => briefCalendarRows(data.value?.calendar ?? []));

// The groups' cards: a hairline and a soft raised shadow
const CARD = "rounded-[1.625rem] bg-white shadow-raised";

const closeDone = () => act(done.value, (item) => briefButtons("done", item, nameOf)[0]!, `${done.value.length} talep kapatıldı`);

const onKey = (e: KeyboardEvent) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "z") {
    e.preventDefault();
    undo();
  }
};
onMounted(() => window.addEventListener("keydown", onKey));
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKey);
  flush();
});

// An organization with the brief off has no pane for it
watch(
  enabled,
  (on) => {
    if (on) return;
    pane.value = "tickets";
    void navigateTo("/", { replace: true });
  },
  { immediate: true },
);
</script>

<template>
  <div class="brief relative flex h-full min-h-0 w-full flex-col bg-desert-storm-25">
    <div v-if="!data" class="flex flex-1 items-center justify-center"><UiSpinner class="size-5 text-(--brief-secondary)" /></div>
    <UiScrollFade v-else color="desert-storm-25" class="min-h-0 flex-1">
      <div class="mx-auto box-content max-w-[clamp(36rem,40%,48rem)] px-5 pt-12 pb-[4.125rem]">
        <div class="px-5">
          <div class="text-[0.9375rem] font-semibold text-(--brief-red)">{{ briefHeaderDate(today) }}</div>
          <h1 class="mt-0.5 text-[2.125rem] leading-[2.5625rem] font-bold text-(--brief-label)">
            {{ expected.length ? `Bugün sizden ${expected.length} şey bekleniyor` : "Bugün sizden bekleyen bir şey kalmadı" }}
          </h1>
        </div>

        <section class="mt-10">
          <div class="flex items-baseline justify-between px-5 pb-2">
            <h2 class="text-[1.0625rem] font-semibold text-(--brief-label)">Sizden bekleniyor</h2>
            <button v-if="folded('expected', expected)" type="button" class="cursor-pointer text-[0.9375rem] text-(--brief-blue)" @click="showAll('expected')">
              Tümü ({{ expected.length }})
            </button>
          </div>
          <div :class="CARD">
            <BriefItem
              v-for="(item, i) in firsts('expected', expected)"
              :key="item.ticket_id"
              :item="item"
              section="expected"
              :divider="i > 0"
              :open="openKey === item.ticket_id"
              @toggle="toggle(item.ticket_id)" />
            <div v-if="!expected.length" class="flex min-h-16 items-center gap-3 py-3.5 pr-4 pl-5">
              <UiSystemIcon name="checkmark.circle.fill" weight="medium" class="size-7 text-(--brief-green)" />
              <div>
                <div class="text-[1.0625rem] font-semibold text-(--brief-label)">Hepsi tamam</div>
                <div class="text-[0.9375rem] text-(--brief-secondary)">Yeni bir iş gelince burada görünür.</div>
              </div>
            </div>
            <BriefRow
              v-if="done.length"
              title="Bitmiş ama sizde görünen işler"
              :sub="done.map((d) => d.title).join(', ')"
              divider
              :open="openKey === 'done'"
              @toggle="toggle('done')">
              <span class="shrink-0 text-[0.8125rem] text-(--brief-secondary)">{{ done.length }} iş</span>
              <button
                type="button"
                class="brief-press brief-glass-soft h-[2.125rem] shrink-0 cursor-pointer rounded-full px-4 text-[0.9375rem] font-semibold text-(--brief-label)"
                @click="closeDone">
                Kapat
              </button>
              <span class="w-[2.125rem] shrink-0" />
              <template #detail>
                <p class="pb-2 text-[0.9375rem] leading-5 text-(--brief-label)">
                  Bu taleplerde sizden beklenen kalmadı. Kapat, size atananları Tamamlandı, açtıklarınızı Kapalı yapar; yorum yazılmaz.
                </p>
                <div class="overflow-hidden rounded-2xl bg-(--brief-well)">
                  <button
                    v-for="(d, n) in done"
                    :key="d.ticket_id"
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left text-[0.9375rem] hover:bg-(--brief-soft)"
                    :class="n ? 'border-t-[0.5px] border-(--brief-sep)' : ''"
                    @click="openTicket(d)">
                    <span class="truncate text-(--brief-label)">{{ d.title }}</span>
                    <span class="shrink-0 text-(--brief-secondary)">{{ d.holder.user_id ? `${nameOf(d.holder.user_id)} devam ediyor` : `#${d.number}` }}</span>
                  </button>
                </div>
              </template>
            </BriefRow>
          </div>
        </section>

        <section v-if="stuck.length" class="mt-10">
          <div class="flex items-baseline justify-between px-5 pb-2">
            <h2 class="text-[1.0625rem] font-semibold text-(--brief-label)">Takılan işler</h2>
            <button v-if="folded('stuck', stuck)" type="button" class="cursor-pointer text-[0.9375rem] text-(--brief-blue)" @click="showAll('stuck')">
              Tümü ({{ stuck.length }})
            </button>
          </div>
          <div :class="CARD">
            <BriefItem
              v-for="(item, i) in firsts('stuck', stuck)"
              :key="item.ticket_id"
              :item="item"
              section="stuck"
              :divider="i > 0"
              :open="openKey === item.ticket_id"
              @toggle="toggle(item.ticket_id)" />
          </div>
        </section>

        <section v-if="calendar.length" class="mt-10">
          <div class="flex items-baseline justify-between px-5 pb-2">
            <h2 class="text-[1.0625rem] font-semibold text-(--brief-label)">Takvim</h2>
            <button v-if="folded('calendar', calendar)" type="button" class="cursor-pointer text-[0.9375rem] text-(--brief-blue)" @click="showAll('calendar')">
              Tümü ({{ calendar.length }})
            </button>
          </div>
          <div :class="CARD">
            <BriefDay
              v-for="(row, i) in firsts('calendar', calendar)"
              :key="row.key"
              :row="row"
              :today="today"
              :divider="i > 0"
              :open="openKey === row.key"
              @toggle="toggle(row.key)" />
          </div>
        </section>

        <div class="mt-12 space-y-1.5 text-center text-[0.8125rem] text-(--brief-secondary)">
          <p v-if="data.info">{{ data.info }} talep sadece bilgi için geldi.</p>
          <p v-if="data.unread">{{ data.unread }} talep henüz okunuyor, birkaç dakika içinde burada olur.</p>
        </div>
      </div>
    </UiScrollFade>

    <Transition name="fade">
      <div
        v-if="toast"
        class="brief-glass absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full py-1.5 pr-1.5 pl-4 text-[0.9375rem] text-(--brief-label)"
        role="status">
        <UiSystemIcon name="checkmark.circle.fill" weight="medium" class="size-4 text-(--brief-green)" />
        {{ toast }}
        <button type="button" class="brief-press h-9 cursor-pointer rounded-full px-3.5 font-semibold text-(--brief-blue) hover:bg-(--brief-soft)" @click="undo">
          Geri al <span class="font-normal opacity-60">{{ undoKey }}</span>
        </button>
      </div>
    </Transition>
  </div>
</template>
