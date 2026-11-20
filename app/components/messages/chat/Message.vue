<script lang="ts">
const clock = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" });
const moment = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const RECEIPTS: Record<ChatReceipt, { icon: string; label: string }> = {
  sending: { icon: "i-akar-icons-clock", label: "Gönderiliyor" },
  sent: { icon: "i-akar-icons-check", label: "Gönderildi" },
  seen: { icon: "i-akar-icons-double-check", label: "Bazıları okudu" },
  read: { icon: "i-akar-icons-double-check", label: "Okundu" },
};
</script>

<script setup lang="ts">
// One message as a bubble, measured on WhatsApp's. `lead` opens a run of messages from one person: it carries the tail
// and, in a group, says who is writing. `receipt` is how far one's own message has got, `replyTo` the message it answers.
const props = defineProps<{ message: ChatMessage; lead: boolean; mine: boolean; group: boolean; receipt?: ChatReceipt; replyTo?: ChatMessage }>();
const emit = defineEmits<{ reply: []; react: [reaction: ReactionKey | null]; edit: []; remove: []; jump: [] }>();

const { me, userMap } = useWorkspace();
const { getPublicUrl } = useFileStorage();

const nameOf = (userId: string) => userName(userMap.value.get(userId));
const named = computed(() => props.group && !props.mine && props.lead);
const senderName = computed(() => nameOf(props.message.author_id));

// Pictures fill the bubble to 3px of its edge, as WhatsApp's do; other files keep the text's padding. A message of
// pictures alone has its time over the last one.
const images = computed(() => props.message.attachments.filter(isImageAttachment));
const files = computed(() => props.message.attachments.filter((item) => !isImageAttachment(item)));
const photoOnly = computed(() => images.value.length > 0 && !files.value.length && !props.message.body && !props.message.deleted_at);
// Pictures at the very top: the menu's corner darkens over them instead of taking the bubble's colour
const photoTop = computed(() => images.value.length > 0 && !named.value && !props.replyTo);

// The time and ticks in the bubble's corner; its text ends with an unseen copy of them to keep their place (.chat-bubble).
const meta = computed(() => `${props.message.edited_at ? "Düzenlendi " : ""}${clock.format(new Date(props.message.created_at))}`);

// ── Reactions ──────────────────────────────────────────────────────────
// One from each person: the pill shows each kind once, in the order it first came, and on hover who gave which.
const myReaction = computed(() => props.message.reactions.find((r) => r.user_id === me.value?.auth_user_id)?.reaction);
const emojis = computed(() => [...new Set(props.message.reactions.map((r) => REACTIONS[r.reaction]))]);
const reactors = computed(() => props.message.reactions.map((r) => `${r.user_id === me.value?.auth_user_id ? "Sen" : nameOf(r.user_id)} ${REACTIONS[r.reaction]}`).join(", "));

// Picking the reaction already given takes it back
const react = (reaction: ReactionKey) => emit("react", reaction === myReaction.value ? null : reaction);

// ── Actions ────────────────────────────────────────────────────────────
// Drawn only under the pointer or while open: a menu on every bubble of a long chat would be most of what the page holds.
const hovered = ref(false);
const menuOpen = ref(false);
const reacting = ref(false);
// Nothing can be done to a message that is still on its way, or to one that was deleted.
const actionable = computed(() => props.receipt !== "sending" && !props.message.deleted_at);

// As written, with mentions as they read ("@Ad Soyad")
const copy = () => navigator.clipboard.writeText(props.message.body.replace(MENTION_REGEX, "@$2")).catch(() => push.error("Mesaj kopyalanamadı."));

// The avatar is UAvatar's own, so it gets UiAvatar's initials and colours here, as the editor's mention menu does
const readers = () =>
  props.message.read_by.map((read) => {
    const label = nameOf(read.user_id);
    return {
      label,
      description: moment.format(new Date(read.read_at)),
      avatar: { src: getPublicUrl("user-avatars", userMap.value.get(read.user_id)?.avatar_path), alt: label, ui: AVATAR_UI, ...avatarFallback(label) },
    };
  });

const items = computed(() => [
  [
    { label: "Yanıtla", icon: "i-akar-icons-reply", onSelect: () => emit("reply") },
    ...(props.message.body ? [{ label: "Kopyala", icon: "i-akar-icons-copy", onSelect: copy }] : []),
    ...(props.mine && props.message.read_by.length ? [{ label: "Okuyanlar", icon: "i-akar-icons-double-check", children: readers() }] : []),
    ...(props.mine ? [{ label: "Düzenle", icon: "i-akar-icons-pencil", onSelect: () => emit("edit") }] : []),
  ],
  ...(props.mine ? [[{ label: "Sil", color: "error" as const, icon: "i-akar-icons-trash-can", onSelect: () => emit("remove") }]] : []),
]);
</script>

<template>
  <!-- Runs stand 12px apart, the messages of one 2px; reactions hang under the bubble and take their room below it -->
  <div class="flex" :class="[mine ? 'justify-end' : 'justify-start', lead ? 'mt-3' : 'mt-0.5', message.reactions.length && 'pb-6.5']">
    <div
      class="chat-bubble relative min-w-0 rounded-[7.5px] bg-(--bubble) pt-1.5 pr-1.75 pb-2 pl-2.25 wrap-anywhere text-neutral-950 shadow-[0_1px_0.5px_rgb(11_20_26/0.13)]"
      :class="[
        mine ? '[--bubble:var(--color-snowy-mint-100)]' : '[--bubble:var(--color-white)]',
        // A bubble with pictures is as wide as they are, its text wrapping under them
        images.length ? 'max-w-61.5' : 'max-w-[65%]',
        lead && (mine ? 'rounded-tr-none' : 'rounded-tl-none'),
        // Without text, the time gets a line of its own under the files
        !message.body && !message.deleted_at && !photoOnly && 'pb-5.5',
      ]"
      :style="{ '--meta': JSON.stringify(meta), '--meta-end': receipt ? '1.1875rem' : undefined }"
      @pointerenter="hovered = true"
      @pointerleave="hovered = false">
      <!-- The tail, with the bubble's shadow under its slope; it points left on someone else's message -->
      <svg v-if="lead" viewBox="0 0 8 13" aria-hidden="true" class="absolute top-0 h-[13px] w-[8px] text-(--bubble)" :class="mine ? 'left-full' : 'right-full -scale-x-100'">
        <path d="M0 1h5.2c1.8 0 2.3 1.2 1.3 2.6L0 12.2z" fill="#0b141a" opacity="0.13" />
        <path d="M0 0h5.2c1.8 0 2.3 1.2 1.3 2.6L0 11.2z" fill="currentColor" />
      </svg>

      <div v-if="named" class="text-[0.8125rem]/5.5 font-medium" :style="{ color: AVATAR_COLORS[avatarHue(senderName)].text }">{{ senderName }}</div>

      <!-- Set as the text is, so the time keeps its place the same way -->
      <div v-if="message.deleted_at" class="mark text-black/60 italic">
        <p><UIcon name="i-akar-icons-block" class="-my-1 -ms-0.5 me-2.25 size-5.5 align-[-0.4em]" />{{ mine ? "Bu mesajı sildin" : "Bu mesaj silindi" }}</p>
      </div>
      <template v-else>
        <!-- Reaches the bubble's edges, as WhatsApp's does; a click goes to the message it quotes -->
        <button
          v-if="replyTo"
          type="button"
          class="-mr-1 mb-1.5 -ml-1.5 block w-[calc(100%+0.625rem)] cursor-pointer text-left"
          :class="named ? 'mt-1.25' : '-mt-0.75'"
          @click="emit('jump')">
          <MessagesChatQuote :message="replyTo" />
        </button>
        <UiAttachmentList
          v-if="images.length"
          media
          :items="images"
          class="-ms-1.5 -me-1"
          :class="[photoTop && '-mt-0.75', named && !replyTo && 'mt-1.25', photoOnly ? '-mb-1.25' : 'mb-1.5']" />
        <UiAttachmentList v-if="files.length" :items="files" :class="message.body && 'mb-1.5'" />
        <UiMarkdown v-if="message.body" :value="message.body" />
      </template>

      <div v-if="photoOnly" class="pointer-events-none absolute inset-x-0.75 bottom-0.75 h-7 rounded-b-md bg-linear-to-t from-[rgb(11_20_26/0.5)] to-transparent" />
      <div
        class="absolute flex items-center text-xs/[0.9375rem] font-[420] tabular-nums"
        :class="photoOnly ? 'right-2 bottom-1.75 text-white' : 'right-1.75 bottom-0.75 text-black/60'">
        {{ meta }}
        <UIcon v-if="receipt" :name="RECEIPTS[receipt].icon" :aria-label="RECEIPTS[receipt].label" class="ms-0.75 size-4" :class="receipt === 'read' && 'text-blue-500'" />
      </div>

      <template v-if="actionable && (hovered || menuOpen || reacting)">
        <UDropdownMenu v-model:open="menuOpen" :items="items" :content="{ align: mine ? 'end' : 'start', sideOffset: 4 }">
          <!-- Over the text's corner, which fades out behind it -->
          <button
            type="button"
            aria-label="Mesaj seçenekleri"
            class="absolute flex cursor-pointer items-start justify-end bg-radial-[at_top_right] to-transparent pt-1.75 pr-1.75"
            :class="
              // Over a picture the shade is clear well before the box's sides (at 70%; its sides lie at 71%), so no edge shows
              photoTop
                ? 'top-0.75 right-0.75 h-11 w-16 rounded-tr-md from-black/35 to-70% text-white'
                : 'top-0 right-0 h-6.5 w-10.5 rounded-tr-[inherit] from-(--bubble) from-55% text-black/60'
            ">
            <UiSystemIcon name="chevron.down" weight="medium" class="size-3" />
          </button>
        </UDropdownMenu>

        <!-- Beside the bubble, towards the middle of the thread; its padding leaves the pointer no gap to cross -->
        <UiReactionPicker v-model:open="reacting" :given="myReaction ? [myReaction] : []" :content="{ side: 'top', sideOffset: 2 }" @pick="react">
          <button type="button" aria-label="Tepki ver" class="group absolute top-1/2 -translate-y-1/2 cursor-pointer px-1.5" :class="mine ? 'right-full' : 'left-full'">
            <span
              class="flex size-6.5 items-center justify-center rounded-full bg-white text-black/60 shadow-[0_1px_4px_rgb(0_0_0/0.1),0_1px_2px_rgb(0_0_0/0.1)] group-hover:text-black/80">
              <UiSystemIcon name="face.smiling" weight="medium" class="size-5" />
            </span>
          </button>
        </UiReactionPicker>
      </template>

      <UiReactionPicker
        v-if="message.reactions.length"
        :given="myReaction ? [myReaction] : []"
        :content="{ side: 'top', align: mine ? 'end' : 'start', sideOffset: 4 }"
        @pick="react">
        <UTooltip :text="reactors" :content="{ side: 'bottom' }">
          <button
            type="button"
            aria-label="Tepkiler"
            class="absolute top-full z-1 -mt-1 flex h-6.5 cursor-pointer items-center gap-1 rounded-full border border-desert-storm-75 bg-white px-1 text-base leading-none shadow-[0_1px_0_rgb(0_0_0/0.07),0_0_3px_rgb(0_0_0/0.04)]"
            :class="mine ? 'right-2' : 'left-2'">
            <span v-for="emoji in emojis" :key="emoji">{{ emoji }}</span>
            <span v-if="message.reactions.length > 1" class="pe-0.5 text-xs text-black/60 tabular-nums">{{ message.reactions.length }}</span>
          </button>
        </UTooltip>
      </UiReactionPicker>
    </div>
  </div>
</template>
