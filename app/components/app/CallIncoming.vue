<script setup lang="ts">
import type { CallIntent } from "~/utils/call";

// The callee's side of a request: who wants what, joined with one click or turned down with a quick reply.
const supabase = useSupabaseClient();
const { me } = useWorkspace();
const { call, incoming, accept, decline, listen } = useCall();
const { name, user } = useWorkspaceUser(() => incoming.value?.userId ?? "");
const replying = ref(false);

const ASKS: Record<CallIntent, string> = {
  talk: "seninle konuşmak istiyor.",
  video: "seninle görüntülü konuşmak istiyor.",
  screen: "ekranını görmek istiyor.",
};
const QUICK_REPLIES = ["5 dk sonra dönerim.", "Yazışalım.", "Toplantıdayım."];

watch(incoming, () => (replying.value = false));

watch(
  () => me.value?.auth_user_id,
  (myId, _, onCleanup) => {
    if (!myId || !canUseCallDevices()) return;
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
  <div class="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center">
    <Transition name="fade">
      <div v-if="incoming" class="shadow-card pointer-events-auto flex w-80 flex-col gap-3 rounded-2xl bg-white p-4">
        <div class="flex items-center gap-3">
          <UiAvatar :name="name" :path="user?.avatar_path" size="md" />
          <p class="text-sm leading-snug">
            <span class="font-semibold">{{ name }}</span>
            {{ ASKS[incoming.intent] }}
          </p>
        </div>
        <p v-if="incoming.intent === 'screen'" class="text-xs text-black/50">Katılırsan neyi paylaşacağını sen seçersin.</p>
        <div class="flex justify-end gap-2">
          <button type="button" class="cursor-pointer px-2 text-xs font-semibold text-black/50 transition hover:text-black" @click="replying = !replying">Şimdi değil</button>
          <button type="button" class="button bg-black/40 px-3.5" @click="accept(true)">Sessiz katıl</button>
          <button type="button" class="button bg-black px-3.5" @click="accept(false)">Katıl</button>
        </div>
        <div v-if="replying" class="flex flex-wrap gap-1.5 border-t border-dashed border-black/10 pt-3">
          <button
            v-for="text in QUICK_REPLIES"
            :key="text"
            type="button"
            class="cursor-pointer rounded-full bg-black/5 px-2.5 py-1 text-[11px] font-semibold transition hover:bg-black hover:text-white"
            @click="decline(text)">
            {{ text }}
          </button>
          <button type="button" class="cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold text-black/50 transition hover:text-black" @click="decline()">
            Reddet
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
