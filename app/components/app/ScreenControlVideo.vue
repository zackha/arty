<script setup lang="ts">
// Screen control's feature video, which everyone watches once, the first time they open Arty on the web or the desktop
// app (the mobile app has no screen control). It sits like the call's stage (Call.vue): Arty blurred behind, the video
// as large as the window allows. It waits on its cover until started with its button, which sits in the blank the
// cover leaves under its line; from then on it can't be closed, skipped or paused and has no sound control. At its end
// it offers to play again or to close. A call coming in takes over: before the end, the video starts again from its
// cover once the call is over; after it, it closes. A video that can't load would leave no way out, so then it steps
// aside until the next time Arty opens.
const user = useSupabaseUser();
const supabase = useSupabaseClient();
const { call, incoming } = useCall();
const { titleStrip } = useDesktopPlatform();

// Played to its end is kept in the person's account (user_metadata, as onboarding_done), so it isn't shown again
// anywhere. In development, ?video plays it again without recording anything.
const replay = import.meta.dev && useRoute().query.video !== undefined;
const due = computed(() => Boolean(user.value) && (replay || !user.value?.user_metadata?.screen_control_video_seen_at));
// Played to its end at least once: it stays until closed, though the account now says it was watched.
const finished = ref(false);
const closed = ref(false);
const broken = ref(false);
const open = computed(() => (due.value || finished.value) && !closed.value && !broken.value && !call.value && !incoming.value);
watch(
  () => Boolean(call.value || incoming.value),
  (busy) => {
    if (busy && finished.value) closed.value = true;
  },
);

const video = ref<HTMLVideoElement>();
const started = ref(false);
// At its end, showing "Tekrar oynat" and "Kapat".
const ended = ref(false);
const duration = ref(0);
const time = ref(0);
// How far it has played: it can't be moved past that.
let reached = 0;

// A play the browser refuses leaves the button there to try again.
const play = () =>
  video.value?.play().then(
    () => (started.value = true),
    () => {},
  );
const rewind = () => {
  time.value = reached = 0;
  ended.value = false;
};
// Each time the modal opens it starts over from its cover, a call having taken it away mid-way included.
const reset = () => {
  duration.value = video.value!.duration;
  rewind();
  started.value = false;
};
const again = () => {
  rewind();
  video.value!.currentTime = 0;
  void play();
};
const onTime = () => {
  time.value = video.value!.currentTime;
  reached = Math.max(reached, time.value);
};
// The browser's own media controls (the toolbar's media hub, a keyboard's media keys) can still pause or seek it. A
// pause while closing (taking it off the page pauses it) is left alone, or it would play on, unseen, under a call.
const resume = () => {
  if (open.value && started.value && !video.value!.ended) void play();
};
const holdPlace = () => {
  if (video.value!.currentTime > reached + 0.5) video.value!.currentTime = reached;
};
// Recorded the first time it ends; if that fails, it simply shows again next time. The session is refreshed so the
// account's new metadata reaches useSupabaseUser.
const onEnded = async () => {
  ended.value = true;
  if (finished.value) return;
  finished.value = true;
  if (replay) return;
  const { error } = await supabase.auth.updateUser({ data: { screen_control_video_seen_at: new Date().toISOString() } });
  if (!error) await supabase.auth.refreshSession();
};

const left = computed(() => formatCountdown(Math.max(0, Math.ceil(duration.value - time.value))));
// The video's buttons, sized with it.
const BUTTON = "flex h-[2.9em] cursor-pointer items-center gap-[0.6em] rounded-full px-[1.4em] font-semibold shadow-lg";
</script>

<template>
  <UModal
    :open="open"
    fullscreen
    :dismissible="false"
    title="Yeni: Ekran kontrolü"
    description="Görüşmede, karşı taraf izin verince onun ekranını fare ve klavyenle kullan."
    :ui="{ overlay: 'bg-black/40 backdrop-blur-md', content: 'bg-transparent' }">
    <template #content>
      <!-- As big as fits under the desktop app's title strip, keeping the video's 16:9 so the play button lands in the
           cover's blank. -->
      <div class="flex size-full items-center justify-center p-6" :style="{ paddingTop: `calc(${titleStrip}px + 1.5rem)` }">
        <div class="@container relative aspect-video overflow-hidden rounded-2xl bg-zinc-950" :style="{ width: `min(100%, calc((100dvh - ${titleStrip}px - 3rem) * 16 / 9))` }">
          <video
            ref="video"
            src="/videos/screen-control.mp4"
            poster="/videos/screen-control.jpg"
            preload="auto"
            playsinline
            disablepictureinpicture
            class="size-full"
            @loadedmetadata="reset"
            @timeupdate="onTime"
            @seeking="holdPlace"
            @pause="resume"
            @ended="onEnded"
            @error="broken = true"
            @contextmenu.prevent />

          <div v-if="!started" class="absolute top-[69.5%] left-[7.05%] flex items-center gap-[0.9em] text-[1.15cqw] text-white">
            <button type="button" :class="[BUTTON, 'bg-white text-black hover:bg-zinc-200']" @click="play">
              <UiSystemIcon name="play.fill" weight="medium" class="size-[0.85em]" />
              Videoyu başlat
            </button>
            <span v-if="duration" class="text-[0.82em] font-medium text-white/60">Sesli · {{ Math.round(duration) }} sn</span>
          </div>

          <!-- Under the logo of its last frame. -->
          <div v-else-if="ended" class="absolute inset-x-0 top-[66%] flex justify-center gap-[0.8em] text-[1.15cqw]">
            <button type="button" :class="[BUTTON, 'bg-white/15 text-white ring-1 ring-white/25 ring-inset hover:bg-white/25']" @click="again">
              <UiSystemIcon name="arrow.counterclockwise" weight="medium" class="size-[0.9em]" />
              Tekrar oynat
            </button>
            <button type="button" :class="[BUTTON, 'bg-white text-black hover:bg-zinc-200']" @click="closed = true">Kapat</button>
          </div>

          <div v-else-if="duration" class="call-hint pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 gap-2.5">
            Yeni: Ekran kontrolü
            <span class="h-0.75 w-24 overflow-hidden rounded-full bg-white/25">
              <span class="block h-full bg-white" :style="{ width: `${(time / duration) * 100}%` }" />
            </span>
            <span class="font-normal text-white/60 tabular-nums">{{ left }} kaldı</span>
          </div>
        </div>
      </div>
    </template>
  </UModal>
</template>
