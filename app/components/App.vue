<script setup lang="ts">
const { me } = useWorkspace();
const route = useRoute();

// The desktop app has no title bar of its own: a strip in the page's colour holds the window's controls (macOS traffic
// lights, Windows' title bar overlay; see electron/main.cjs, which uses the same heights), names the open pane and drags
// the window. The panes start where the strip ends, their usual top gap tucked under it.
const { titleStrip: strip } = useDesktopPlatform();
const PANE_TITLES: Record<string, string> = { tickets: "Talepler", messages: "Mesajlar", notes: "Notlar", brief: "Günlük özet" };
// Each pane but Talepler lives at its own name (/messages, /notes, /brief); Talepler has / and /ticket/…
const pane = useState("pane", () => Object.keys(PANE_TITLES).find((p) => route.path.startsWith(`/${p}`)) ?? "tickets");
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
          <Brief v-else-if="pane === 'brief'" />
        </Transition>
      </section>
    </main>
    <AppCallIncoming />
    <AppCall />
    <AppScreenPicker />
    <AppScreenControlVideo />
  </div>
  <div v-if="strip" class="fixed inset-x-0 top-0 flex items-center justify-center text-xs font-semibold text-black/50 [-webkit-app-region:drag]" :style="{ height: `${strip}px` }">
    {{ PANE_TITLES[pane] }}
  </div>
</template>
