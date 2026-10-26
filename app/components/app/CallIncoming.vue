<script setup lang="ts">
import type { CallIntent } from "~/utils/call";

// The callee's side of a request, front and centre: who wants what, three choices (decline, join muted, join)
// and quick replies that say "later" instead of "no". It closes itself when the caller gives up.
const supabase = useSupabaseClient();
const { me } = useWorkspace();
const { call, incoming, accept, decline, listen } = useCall();
const { name, user } = useWorkspaceUser(() => incoming.value?.userId ?? "");
const { getPublicUrl } = useFileStorage();

// "Kabul et" and "Reddet" on the desktop app's Windows call notification: the same as joining or declining here.
onMounted(() => window.electron?.onCallAnswer?.((yes) => incoming.value && (yes ? accept(false) : decline())));

const ASKS: Record<CallIntent, string> = {
  talk: "Seninle konuşmak istiyor",
  video: "Seninle görüntülü konuşmak istiyor",
  screen: "Ekranını görmek istiyor",
};
const QUICK_REPLIES = ["5 dk sonra dönerim.", "Yazışalım.", "Toplantıdayım."];
const intentIcon = computed(() => CALL_INTENTS.find((intent) => intent.id === incoming.value?.intent)?.icon);

// While it rings the tab title alternates with "📞 <name> arıyor", so a background or still-silent tab catches the eye.
const blink = ref(false);
useHead({ title: () => (incoming.value && blink.value ? `📞 ${name.value} arıyor` : undefined) }, { tagPriority: "high" });

const secondsLeft = ref(0);
watch(
  () => incoming.value?.expiresAt,
  (expiresAt, _, onCleanup) => {
    if (!expiresAt) return;
    const tick = () => {
      blink.value = !blink.value;
      secondsLeft.value = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      if (!secondsLeft.value) incoming.value = null;
    };
    tick();
    const timer = setInterval(tick, 1000);
    const stopRinging = playCallSound("incoming");
    // The desktop app also says so outside the window, while it's hidden or behind others.
    if (incoming.value)
      window.electron?.notifyCall?.({ title: `${name.value} arıyor`, body: ASKS[incoming.value.intent], icon: getPublicUrl("user-avatars", user.value?.avatar_path) });
    onCleanup(() => {
      clearInterval(timer);
      stopRinging();
      window.electron?.endCallNotification?.();
      blink.value = false;
    });
  },
  { immediate: true },
);

watch(
  () => me.value?.auth_user_id,
  (myId, _, onCleanup) => {
    if (!myId || !canUseCallDevices()) return;
    prepareCallSound();
    const inbox = listen(myId);
    onCleanup(() => {
      call.value?.hangUp();
      incoming.value = null;
      void supabase.removeChannel(inbox);
    });
  },
  { immediate: true },
);
</script>

<template>
  <!-- A Nuxt UI modal like the app's other dialogs: same overlay, animation and focus handling; it only closes
       through one of its own choices, never by clicking outside or Esc. -->
  <UModal :open="Boolean(incoming)" :dismissible="false" :title="name" :description="incoming ? ASKS[incoming.intent] : ''" :ui="{ content: 'max-w-75 rounded-[28px]' }">
    <template #content>
      <div v-if="incoming" class="flex flex-col items-center px-5.5 pt-6.5 pb-5 text-center">
        <div class="pulse relative mb-2.5">
          <UiAvatar :name="name" :path="user?.avatar_path" size="3xl" class="size-19" />
          <span class="absolute -right-0.5 -bottom-0.5 z-10 grid size-6.5 place-items-center rounded-full bg-black text-white ring-3 ring-white">
            <UIcon v-if="intentIcon" :name="intentIcon" class="size-3.5" />
          </span>
        </div>
        <p class="text-[17px] font-semibold tracking-tight">{{ name }}</p>
        <p class="mt-0.5 text-[13px] text-black/50">{{ ASKS[incoming.intent] }}</p>
        <p v-if="incoming.intent === 'screen'" class="mt-1 text-xs text-black/40">Neyi paylaşacağını sen seçersin.</p>

        <div class="mt-4 flex justify-center gap-7">
          <button type="button" class="group flex cursor-pointer flex-col items-center gap-1.5 text-[11px] font-semibold text-black/50" @click="decline()">
            <span class="grid size-13 place-items-center rounded-full bg-red-500 text-white transition group-hover:bg-red-600 group-active:scale-95">
              <UIcon name="i-heroicons-phone-x-mark-solid" class="size-5" />
            </span>
            Reddet
          </button>
          <button type="button" class="group flex cursor-pointer flex-col items-center gap-1.5 text-[11px] font-semibold text-black/50" @click="accept(true)">
            <span class="grid size-13 place-items-center rounded-full bg-black/7 text-black transition group-hover:bg-black/12 group-active:scale-95">
              <UIcon name="i-lucide-mic-off" class="size-5" />
            </span>
            Sessiz
          </button>
          <button type="button" class="group flex cursor-pointer flex-col items-center gap-1.5 text-[11px] font-semibold text-black/50" @click="accept(false)">
            <span class="grid size-13 place-items-center rounded-full bg-green-500 text-white transition group-hover:bg-green-600 group-active:scale-95">
              <UIcon v-if="intentIcon" :name="intentIcon" class="size-5" />
            </span>
            Katıl
          </button>
        </div>

        <div class="mt-3.5 flex flex-wrap justify-center gap-1.5">
          <button
            v-for="text in QUICK_REPLIES"
            :key="text"
            type="button"
            class="cursor-pointer rounded-full bg-black/5 px-2.5 py-1.5 text-[11px] font-semibold transition-colors hover:bg-black hover:text-white"
            @click="decline(text)">
            {{ text }}
          </button>
        </div>
        <p class="mt-2.5 text-[11px] text-black/35 tabular-nums">{{ secondsLeft }} sn içinde düşer</p>
      </div>
    </template>
  </UModal>
</template>

<style scoped>
/* Two rings pulse out of the avatar: "someone is asking for you". */
.pulse::before,
.pulse::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  border: 2px solid var(--color-green-500);
  animation: pulse 2s ease-out infinite;
}
.pulse::after {
  animation-delay: 1s;
}
@keyframes pulse {
  from {
    transform: scale(1);
    opacity: 0.6;
  }
  to {
    transform: scale(1.5);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pulse::before,
  .pulse::after {
    display: none;
  }
}
</style>
