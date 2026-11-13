<script setup lang="ts">
import type { CallIntent } from "~/utils/call";

const props = defineProps<{ userId: string }>();
const emit = defineEmits<{ close: [] }>();

const { user, name, status, idleFor, callWith, online, places, userTeams } = useWorkspaceUser(() => props.userId);
// "Desktop · macOS 26.6", "Web · Windows 11": what kind of client, on which system.
const KINDS: Record<PresencePlatform, string> = { macos: "Desktop", windows: "Desktop", web: "Web", ios: "Mobile", android: "Mobile" };
const PLACE_ICONS: Record<PresencePlatform, string> = {
  macos: "i-heroicons-computer-desktop",
  windows: "i-heroicons-computer-desktop",
  web: "i-heroicons-globe-alt",
  ios: "i-heroicons-device-phone-mobile",
  android: "i-heroicons-device-phone-mobile",
};
const placeName = (place: (typeof places.value)[number]) => [KINDS[place.platform], place.system].filter(Boolean).join(" · ");
// Underneath, quieter: "Istanbul, Türkiye · Boşta 5 dk". With one place, the status line above already says it.
const placeNote = (place: (typeof places.value)[number]) =>
  [place.location, places.value.length < 2 ? "" : place.status === "call" ? "Görüşmede" : place.status === "idle" ? `Boşta ${place.idleFor}` : ""].filter(Boolean).join(" · ");
const { me } = useWorkspace();
const { name: partnerName } = useWorkspaceUser(callWith);
const isMe = computed(() => me.value?.auth_user_id === props.userId);
const { start } = useCall();
const copied = ref(false);

// Calls need them online; talking and video also need a mic and camera here, watching a screen doesn't.
const calls = computed(() =>
  CALL_INTENTS.map((intent) => ({
    ...intent,
    label: intent.id === "screen" ? "Ekran" : intent.id === "talk" ? "Ara" : intent.label,
    // Someone already on a call would only get an automatic "busy" reply.
    enabled: online.value && status.value !== "call" && (intent.id === "screen" || canUseCallDevices()),
  })),
);
const { threads, pending, activeId, clearPending } = useMessages();
const pane = useState("pane");
const openDmRequest = useState<string>("chat:open-dm", () => "");
const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);
const ticketCreateAssignee = useState<string>("ticket-create-assignee", () => "");

const openDm = () => {
  const existing = threads.value.find((t) => !t.title?.trim() && t.participant_user_ids?.length === 1 && t.participant_user_ids[0] === props.userId)?.id;

  emit("close");
  clearPending();
  pane.value = "messages";
  navigateTo("/messages");

  if (existing) {
    activeId.value = existing;
    openDmRequest.value = existing;
  } else {
    pending.value = {
      title: null,
      display_title: name.value,
      participant_user_ids: [props.userId],
      iconFile: null,
      icon_src: null,
      messages: [],
      created_at: new Date().toISOString(),
    };
    activeId.value = PENDING_ID;
    openDmRequest.value = PENDING_ID;
  }
};

const startCall = (intent: CallIntent) => {
  emit("close");
  start(props.userId, intent);
};

const copyEmail = async () => {
  if (!user.value?.email) return;
  await navigator.clipboard.writeText(user.value.email).catch(() => {});
  copied.value = true;
  setTimeout(() => (copied.value = false), 1600);
};

const openTicket = () => {
  emit("close");
  ticketCreateAssignee.value = props.userId;
  ticketCreateOpen.value = true;
};
</script>

<template>
  <div class="flex flex-col bg-white text-black">
    <div class="flex flex-col items-center px-4 pt-5.5 pb-4 text-center">
      <UiAvatar :user="user" loading="lazy" size="3xl" class="mb-3 size-21" />
      <div class="flex flex-wrap items-center justify-center gap-1.5">
        <p class="text-lg leading-tight font-semibold tracking-tight">{{ name }}</p>
        <UiDepartedBadge :user="user" />
      </div>
      <p v-if="user?.description" class="mt-0.5 text-xs text-black/50">{{ user.description }}</p>
      <p class="mt-1.5 flex items-center gap-1.5 text-xs text-black/50">
        <span
          class="size-1.75 rounded-full"
          :class="status === 'active' ? 'bg-emerald-500' : status === 'call' ? 'bg-violet-500' : status === 'idle' ? 'bg-orange-400' : 'bg-zinc-400'" />
        <template v-if="status === 'active'">Çevrimiçi</template>
        <template v-else-if="status === 'call'">{{ callWith === me?.auth_user_id ? "Seninle görüşmede" : `${partnerName || "Biriyle"} ile görüşmede` }}</template>
        <template v-else-if="status === 'idle'">Boşta {{ idleFor }}</template>
        <span v-else-if="user?.last_seen_at"><NuxtTime locale="tr-TR" :datetime="user.last_seen_at" relative /> görüldü</span>
        <template v-else>Çevrimdışı</template>
      </p>
    </div>

    <div v-if="!isMe && !user?.deactivated_at" class="grid grid-cols-3 gap-1.5 px-3.5 pb-3.5">
      <button
        v-for="action in calls"
        :key="action.id"
        type="button"
        :disabled="!action.enabled"
        class="flex cursor-pointer flex-col items-center gap-1 rounded-xl bg-black/5 py-2.5 text-[11px] font-semibold text-blue-500 transition-colors hover:bg-black/8 disabled:cursor-default disabled:text-black disabled:opacity-30 disabled:hover:bg-black/5"
        @click="startCall(action.id)">
        <UIcon :name="action.icon" class="size-4" />
        {{ action.label }}
      </button>
    </div>

    <div v-if="places.length" class="mx-3.5 mb-2 divide-y divide-black/8 overflow-hidden rounded-xl bg-black/5 text-xs">
      <div v-for="place in places" :key="place.platform" class="flex items-center gap-2.5 px-3 py-2.5">
        <UIcon :name="PLACE_ICONS[place.platform]" class="size-4 shrink-0 text-black/60" />
        <div class="min-w-0 flex-1 text-left wrap-break-word">
          <p>{{ placeName(place) }}</p>
          <p v-if="placeNote(place)" class="text-black/45">{{ placeNote(place) }}</p>
        </div>
        <span class="size-1.5 shrink-0 rounded-full" :class="place.status === 'active' ? 'bg-emerald-500' : place.status === 'call' ? 'bg-violet-500' : 'bg-orange-400'" />
      </div>
    </div>

    <div class="mx-3.5 mb-3.5 divide-y divide-black/8 overflow-hidden rounded-xl bg-black/5 text-xs">
      <div v-if="userTeams.length" class="flex items-center gap-2.5 px-3 py-2.5">
        <UIcon name="i-heroicons-user-group" class="size-4 shrink-0 text-black/60" />
        <div class="min-w-0 text-left">
          <p class="text-[11px] text-black/45">Ekipler</p>
          <p class="truncate">{{ userTeams.join(", ") }}</p>
        </div>
      </div>
      <button v-if="user?.email" type="button" class="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left hover:bg-black/4" @click="copyEmail">
        <UIcon name="i-heroicons-envelope" class="size-4 shrink-0 text-black/60" />
        <div class="min-w-0 flex-1">
          <p class="text-[11px] text-black/45">E-posta</p>
          <p class="truncate text-blue-500">{{ user.email }}</p>
        </div>
        <span v-if="copied" class="text-[11px] font-semibold text-emerald-600">Kopyalandı</span>
      </button>
      <button
        v-if="!isMe && !user?.deactivated_at"
        type="button"
        class="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left hover:bg-black/4"
        @click="openTicket">
        <UIcon name="i-heroicons-plus" class="size-4 shrink-0 text-black/60" />
        <span class="flex-1">Talep ata</span>
        <UIcon name="i-heroicons-chevron-right-20-solid" class="size-4 text-black/30" />
      </button>
      <button v-if="!isMe" type="button" class="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left hover:bg-black/4" @click="openDm">
        <UIcon name="i-heroicons-chat-bubble-oval-left" class="size-4 shrink-0 text-black/60" />
        <span class="flex-1">Mesaj</span>
        <UIcon name="i-heroicons-chevron-right-20-solid" class="size-4 text-black/30" />
      </button>
    </div>
  </div>
</template>
