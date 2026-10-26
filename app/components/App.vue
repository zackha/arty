<script setup lang="ts">
const { me } = useWorkspace();
const route = useRoute();
const pane = useState("pane", () => (route.path.startsWith("/messages") ? "messages" : route.path.startsWith("/notes") ? "notes" : "tickets"));

// The desktop app has no title bar of its own: a strip in the page's colour holds the window's controls (macOS traffic
// lights, Windows' title bar overlay; see electron/main.cjs, which uses the same heights), names the open pane and drags
// the window. The panes start where the strip ends, their usual top gap tucked under it.
const { platform, hasTitleStrip } = useDesktopPlatform();
const STRIP_HEIGHTS: Record<string, number> = { mac: 28, win: 32 };
const strip = hasTitleStrip ? (STRIP_HEIGHTS[platform] ?? 0) : 0;
const PANE_TITLES: Record<string, string> = { tickets: "Talepler", messages: "Mesajlar", notes: "Notlar" };
</script>

<template>
  <div class="fixed inset-0 flex overflow-hidden" :style="strip ? { top: `calc(${strip}px - 0.75rem)` } : undefined">
    <AppSidebar :data="me || undefined" />
    <main class="flex min-w-0 flex-1 flex-col overflow-hidden">
      <section class="m-3 ml-0 flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-black/15 bg-white">
        <Transition name="page" mode="out-in">
          <Tickets v-if="pane === 'tickets'" />
          <Messages v-else-if="pane === 'messages'" />
          <Notes v-else-if="pane === 'notes'" />
        </Transition>
      </section>
    </main>
    <AppCallIncoming />
    <AppCall />
    <AppScreenPicker />
  </div>
  <div v-if="strip" class="fixed inset-x-0 top-0 flex items-center justify-center text-xs font-semibold text-black/50 [-webkit-app-region:drag]" :style="{ height: `${strip}px` }">
    {{ PANE_TITLES[pane] }}
  </div>
</template>
