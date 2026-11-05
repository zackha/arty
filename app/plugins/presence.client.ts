// Who is around, via Supabase Realtime Presence keyed by user id.
// Active means real input (click, key, scroll, pointer) within the last few minutes. A tab left open on an
// unattended or sleeping computer turns idle and keeps the time it was last used, which is also when
// last_seen_at was last written. While a call is live the status is "call", with whom, and never idle.
// The desktop app counts input anywhere on the computer, so someone working in another app with Arty in the tray is
// still active; a locked screen is idle at once.
const IDLE_AFTER_MS = 5 * 60_000;
// Someone who drops out is kept for a moment, so a reload or a brief reconnect doesn't flash them offline.
const OFFLINE_GRACE_MS = 10_000;
// While active, last_seen_at is written at most this often.
const TOUCH_EVERY_MS = 60_000;
const INPUT_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
// When tabs or devices are merged, being on a call beats being active, which beats being idle.
const RANK: Record<PresenceStatus, number> = { idle: 0, active: 1, call: 2 };

type Meta = { userId: string; status?: PresenceStatus; activeAt?: string; callWith?: string; platform?: PresencePlatform; system?: string; location?: string };

// Folds another tab's or device's status into a merged entry: the best status, the latest activity.
const absorb = (into: { status: PresenceStatus; activeAt: string }, seen: { status: PresenceStatus; activeAt: string }) => {
  if (RANK[seen.status] > RANK[into.status]) into.status = seen.status;
  if (seen.activeAt > into.activeAt) into.activeAt = seen.activeAt;
};

// "26.6.2" → "macOS 26.6".
const macLabel = (version: string) => `macOS ${version.split(".").slice(0, 2).join(".")}`;

// The system's exact version: the desktop app asks the system itself, a Chromium browser tells it through client hints
// (Safari and Firefox don't, so they keep the bare name). Both count Windows 11 their own way: the desktop app sees
// 10.0.<build> with builds from 22000, client hints number it 13 and up.
const readSystemVersion = async (): Promise<string | undefined> => {
  const app = await window.electron?.appInfo?.();
  if (app) return app.platform === "macos" ? macLabel(app.osVersion) : `Windows ${Number(app.osVersion.split(".")[2]) >= 22000 ? 11 : 10}`;
  const hints = await navigator.userAgentData?.getHighEntropyValues(["platformVersion"]).catch(() => undefined);
  if (hints?.platform === "macOS" && hints.platformVersion) return macLabel(hints.platformVersion);
  if (hints?.platform === "Windows" && hints.platformVersion) return `Windows ${Number(hints.platformVersion.split(".")[0]) >= 13 ? 11 : 10}`;
};

export default defineNuxtPlugin(() => {
  const { platform: os, isElectron, isQuickTicket } = useDesktopPlatform();
  if (isQuickTicket) return;

  const supabase = useSupabaseClient();
  const { me, users, presence, load } = useWorkspace();
  const { call } = useCall();
  const callWith = () => (call.value?.state === "live" ? call.value.userId : undefined);

  // Where this client runs, for person cards: the system's name at once, its version once known.
  const platform: PresencePlatform = isElectron ? (os === "mac" ? "macos" : "windows") : "web";
  const system = ref(os === "mac" ? "macOS" : os === "win" ? "Windows" : undefined);
  void readSystemVersion().then((version) => version && (system.value = version));
  // "Istanbul, Türkiye", by IP (/api/me/location), read once signed in.
  const location = ref<string>();

  // Heartbeats run in a worker (nuxt.config), so background tabs aren't dropped by timer throttling;
  // a socket that still dies, on a network change or a wake from sleep, reconnects.
  supabase.realtime.onHeartbeat((beat) => beat === "disconnected" && supabase.realtime.connect());

  let activeAt = Date.now();
  let touchedAt = 0;
  let locked = false;
  const status = ref<PresenceStatus>("active");
  const isActive = () => !locked && Date.now() - activeAt < IDLE_AFTER_MS;
  const refresh = () => (status.value = callWith() ? "call" : isActive() ? "active" : "idle");

  const touchLastSeen = () => {
    if (!me.value || !isActive()) return;
    touchedAt = Date.now();
    navigator.sendBeacon("/api/me/last-seen");
  };

  const markActive = (at: number) => {
    activeAt = Math.max(activeAt, at);
    refresh();
    if (activeAt - touchedAt > TOUCH_EVERY_MS) touchLastSeen();
  };
  const onInput = () => markActive(Date.now());

  // Desktop app only: the computer's own last input and lock state.
  const readSystemInput = async () => {
    const input = await window.electron?.systemInput?.();
    if (!input) return refresh();
    locked = input.locked;
    markActive(Date.now() - input.idleSeconds * 1000);
  };

  watch(
    () => [me.value?.org_id, me.value?.auth_user_id] as const,
    ([orgId, userId], _, onCleanup) => {
      if (!orgId || !userId) return;

      const channel = supabase.channel(`workspace:presence:${orgId}`, { config: { presence: { key: userId } } });
      const track = () =>
        channel.track({
          userId,
          status: refresh(),
          activeAt: new Date(activeAt).toISOString(),
          callWith: callWith(),
          platform,
          system: system.value,
          location: location.value,
        } satisfies Meta);
      void $fetch<{ location: string | null }>("/api/me/location")
        .then((found) => (location.value = found.location ?? undefined))
        .catch(() => {});
      const leaving = new Map<string, ReturnType<typeof setTimeout>>();

      // Gone for good: last seen is when they left if they were around, or when they were last active if idle.
      const goOffline = (id: string, leftAt: string) => {
        leaving.delete(id);
        const { [id]: last, ...rest } = presence.value;
        presence.value = rest;
        const seen = last?.status === "idle" ? last.activeAt : leftAt;
        users.value = users.value.map((u) => (u.auth_user_id === id && seen && seen > (u.last_seen_at ?? "") ? { ...u, last_seen_at: seen } : u));
      };

      channel
        .on("presence", { event: "sync" }, () => {
          // One entry per person across their tabs: on a call or active if any tab is, last active at the latest tab.
          // Ids come from the payload, not the key, so clients on older builds are counted too.
          const next: Record<string, Presence> = {};
          for (const meta of Object.values(channel.presenceState<Meta>()).flat()) {
            const seen = { status: meta.status ?? "active", activeAt: meta.activeAt ?? new Date().toISOString() };
            const person = (next[meta.userId] ??= { ...seen, places: [] });
            absorb(person, seen);
            person.callWith ??= meta.callWith;
            // One place per kind of client, so several browser tabs are one "web". Older builds don't say where they run.
            if (!meta.platform) continue;
            const place = person.places.find((p) => p.platform === meta.platform);
            if (place) absorb(place, seen);
            else person.places.push({ platform: meta.platform, system: meta.system, location: meta.location, ...seen });
          }

          for (const id of Object.keys(presence.value)) {
            if (next[id]) {
              clearTimeout(leaving.get(id));
              leaving.delete(id);
            } else if (!leaving.has(id)) {
              leaving.set(id, setTimeout(goOffline, OFFLINE_GRACE_MS, id, new Date().toISOString()));
            }
          }
          for (const id of leaving.keys()) next[id] = presence.value[id]!;
          presence.value = next;
        })
        // Signed out everywhere on another device. Only a hint: getUser() drops the session only if the server already ended it.
        .on("broadcast", { event: "signout" }, ({ payload }) => payload?.userId === userId && void supabase.auth.getUser())
        // Someone was removed from the organization: everyone's lists refresh, and load() signs out the person it concerns.
        .on("broadcast", { event: "removed" }, () => void load())
        // Runs again after every automatic rejoin, so tracking survives reconnects with a fresh status.
        .subscribe((state) => {
          if (state !== "SUBSCRIBED") return;
          void track();
          touchLastSeen();
        });

      const stopStatusWatch = watch([status, callWith, system, location], () => void track());

      onCleanup(() => {
        stopStatusWatch();
        leaving.forEach(clearTimeout);
        presence.value = {};
        void supabase.removeChannel(channel);
      });
    },
    { immediate: true },
  );

  // Coming back to the tab or window counts as input; nothing else needs a timer beyond noticing the switch to idle
  // (and, in the desktop app, reading the computer's input).
  for (const event of INPUT_EVENTS) window.addEventListener(event, onInput, { passive: true });
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && onInput());
  window.addEventListener("focus", onInput);
  window.addEventListener("pagehide", touchLastSeen);
  setInterval(() => void readSystemInput(), 30_000);
});
