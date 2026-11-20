<script setup lang="ts">
const emit = defineEmits<{
  reply: [id: string];
  remove: [id: string];
}>();

const { activeMessages, messageMap, meId, activeThread, isGroup, isPending, usersById, pendingOptimisticIds, updateMessage, react, activeId } = useMessages();

const inGroup = computed(() => isGroup(activeThread.value));
// A thread not yet loaded this session waits for its messages, however long that takes: a failed load keeps waiting,
// and realtime's reconcile (reconnect, focus) loads it again. A thread loaded before opens from memory.
const loading = computed(() => !isPending() && !(activeId.value in messageMap.value));

// ── Edit modal ─────────────────────────────────────────────────────────
const editingMessage = ref<ChatMessage | null>(null);

const closeEdit = () => {
  editingMessage.value = null;
};

const handleSave = async (messageId: string, body: string) => {
  if (!activeId.value) return;
  try {
    await updateMessage(activeId.value, messageId, body);
    closeEdit();
  } catch {
    push.error("Mesaj düzenlenemedi.");
  }
};

// ── Rows ───────────────────────────────────────────────────────────────
// Days are the reader's own (a message sent at 01:00 belongs to that day, whatever the date is in UTC), named as
// WhatsApp names them: today, yesterday, the weekday for the rest of the week, then the date.
const weekday = new Intl.DateTimeFormat("tr-TR", { weekday: "long" });
const date = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });

const dayOf = (message: ChatMessage) => {
  const sent = new Date(message.created_at);
  return new Date(sent.getFullYear(), sent.getMonth(), sent.getDate()).getTime();
};

const dayLabel = (day: number) => {
  const now = new Date();
  const ago = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - day) / 86_400_000);
  if (ago <= 0) return "Bugün";
  if (ago === 1) return "Dün";
  return ago < 7 ? weekday.format(day) : date.format(day);
};

// Whose reading makes a message read: the thread's other people, less those who have left the organization.
const readers = computed(() => (activeThread.value?.participant_user_ids ?? []).filter((id) => !usersById.value.get(id)?.deactivated_at));

const receiptOf = (message: ChatMessage): ChatReceipt => {
  if (pendingOptimisticIds.value.has(message.id)) return "sending";
  const seen = new Set(message.read_by.map((read) => read.user_id));
  if (!seen.size) return "sent";
  return readers.value.every((id) => seen.has(id)) ? "read" : "seen";
};

// A message with what its place in the thread decides: whether it leads a run of one person's messages, how far it has
// got when it is one's own, and the message it answers.
type Row = { message: ChatMessage; mine: boolean; lead: boolean; receipt?: ChatReceipt; replyTo?: ChatMessage };

// The thread by day, each under its label, which stays at the top while its day is read (as WhatsApp's does)
const days = computed(() => {
  const byId = new Map(activeMessages.value.map((message) => [message.id, message]));
  const out: { day: number; label: string; rows: Row[] }[] = [];
  activeMessages.value.forEach((message, index, all) => {
    const before = all[index - 1];
    const day = dayOf(message);
    const opensDay = !before || dayOf(before) !== day;
    if (opensDay) out.push({ day, label: dayLabel(day), rows: [] });
    const mine = message.author_id === meId.value;
    out.at(-1)!.rows.push({
      message,
      mine,
      lead: opensDay || before?.author_id !== message.author_id,
      receipt: mine && !message.deleted_at ? receiptOf(message) : undefined,
      replyTo: message.reply_to_id ? byId.get(message.reply_to_id) : undefined,
    });
  });
  return out;
});

// ── Scroll ─────────────────────────────────────────────────────────────
// The scroller is a reversed column, so it rests at the bottom: scrollTop is 0 there and negative further up. At 0 the
// browser keeps the newest message in view as the thread grows (a message arrives, an image loads); anywhere else it
// holds what is being read in place (scroll anchoring). Opening a thread remounts the list, so each starts at rest.
const AWAY_PX = 120;
const scroller = useTemplateRef<HTMLElement>("scroller");
const away = ref(false);
// Messages from others that came in while reading further up
const missed = ref(0);

const onScroll = () => {
  away.value = scroller.value!.scrollTop < -AWAY_PX;
  if (!away.value) missed.value = 0;
};

// A scroll can stop a fraction of a pixel short of 0, device pixels being finer than CSS ones. The browser takes that
// for a place to hold, and new messages would land out of view: within a pixel of the bottom is the bottom.
const settle = () => {
  if (Math.trunc(scroller.value!.scrollTop) === 0) scroller.value!.scrollTop = 0;
};

// Brings a quoted message into view and marks it for a moment.
const jumpTo = (id: string) => {
  const row = scroller.value?.querySelector(`[data-message="${id}"]`);
  row?.scrollIntoView({ block: "center", behavior: "smooth" });
  row?.animate([{ backgroundColor: "rgb(0 0 0 / 0.12)" }, { backgroundColor: "transparent" }], { duration: 1600, easing: "ease-in" });
};

// One's own new message brings the bottom back; someone else's is counted on the button that goes there.
watch(
  () => activeMessages.value.length,
  (count, before) => {
    if (count <= before || !scroller.value) return;
    if (activeMessages.value.at(-1)?.author_id === meId.value) scroller.value.scrollTop = 0;
    else if (away.value) missed.value += count - before;
  },
);
</script>

<template>
  <div class="relative flex min-h-0 flex-1 flex-col">
    <!-- One child, so the reversed column turns the scrolling around but not the messages' order -->
    <div ref="scroller" class="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain" @scroll.passive="onScroll" @scrollend="settle">
      <div class="ps-15.5 pe-14.25 pb-2">
        <section v-for="day in days" :key="day.day">
          <!-- 12px above it in the thread, 4px under the header while it stays -->
          <div class="sticky -top-2 z-2 flex justify-center pt-3">
            <div class="rounded-md bg-white/90 px-3 py-1 text-[0.78125rem]/4 font-medium text-black/60 shadow-[0_0_1px_1px_rgb(0_0_0/0.06),0_1px_0_rgb(0_0_0/0.05)]">
              {{ day.label }}
            </div>
          </div>

          <MessagesChatMessage
            v-for="row in day.rows"
            :key="row.message.id"
            :data-message="row.message.id"
            :message="row.message"
            :lead="row.lead"
            :mine="row.mine"
            :group="inGroup"
            :receipt="row.receipt"
            :reply-to="row.replyTo"
            @reply="emit('reply', row.message.id)"
            @react="react(activeId, row.message.id, $event)"
            @edit="editingMessage = row.message"
            @remove="emit('remove', row.message.id)"
            @jump="row.replyTo && jumpTo(row.replyTo.id)" />
        </section>

        <div v-if="loading" class="flex justify-center pb-4">
          <div role="status" aria-label="Mesajlar yükleniyor" class="flex size-9 items-center justify-center rounded-full bg-white shadow-[0_1px_0.5px_rgb(11_20_26/0.13)]">
            <UiSpinner class="size-4 text-black/55" />
          </div>
        </div>
      </div>
    </div>

    <Transition name="scale">
      <button
        v-if="away"
        type="button"
        aria-label="En alta in"
        class="absolute right-3 bottom-3 flex size-10.5 cursor-pointer items-center justify-center rounded-full bg-white text-black/60 shadow-md"
        @click="scroller!.scrollTo({ top: 0, behavior: 'smooth' })">
        <UiSystemIcon name="chevron.down" weight="medium" class="size-4" />
        <UiCountBadge :count="missed" small class="absolute -top-1.5 -left-1.5 bg-green-600" />
      </button>
    </Transition>

    <MessagesChatEditModal :message="editingMessage" @save="handleSave" @close="closeEdit" />
  </div>
</template>
