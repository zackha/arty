import type { RealtimeChannel } from "@supabase/supabase-js";

// Who is around, via Supabase Realtime Presence keyed by user id.
// Active means real input (click, key, scroll, pointer) within the last few minutes. A tab left open on an
// unattended or sleeping computer turns idle and keeps the time it was last used, which is also when
// last_seen_at was last written. While a call is live the status is "call", with whom, and never idle.
// The desktop app counts input anywhere on the computer, so someone working in another app with Arty in the tray is
// still active; a locked screen is idle at once, and a computer going to sleep is offline at once.
// The desktop app in the tray or behind other windows and a background tab stay online: Realtime reconnects them as it
// does a visible page.
const IDLE_AFTER_MS = 5 * 60_000;
// Someone who drops out is kept for a moment, so a reload or a brief reconnect doesn't flash them offline.
const OFFLINE_GRACE_MS = 10_000;
// While active, last_seen_at is written at most this often.
const TOUCH_EVERY_MS = 60_000;
// What has to keep time in a hidden page runs on this tick, from a worker: there the page's own timers slow down to
// once a minute, a worker's don't (Realtime's heartbeat runs in one too).
const TICK_MS = 2000;
// Realtime counts every presence send, an unchanged one too, and closes the channel at the 6th within 30 seconds: at most
// this many go out in any 30 seconds (and a second more, for the time a send takes to arrive), the latest state going out
// once there's room.
const SENDS_PER_WINDOW = 4;
const SEND_WINDOW_MS = 31_000;
// The state goes out again at least this often, unchanged too. A send Realtime doesn't take means the channel is gone on
// its side while this client still counts it joined (Phoenix 0.4.5 can leave channels so after a reconnect), and the
// connection is renewed.
const KEEP_EVERY_MS = 30_000;
// More than this between two ticks: the computer was asleep (its clock moves on, timers don't).
const SLEPT_AFTER_MS = 10_000;
// A connection check waits this long twice: for whatever queued up meanwhile to run, then for its heartbeat's answer,
// which a live connection gives in tens of milliseconds.
const CHECK_WAIT_MS = 1000;
const INPUT_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
// When tabs or devices are merged, being on a call beats being active, which beats being idle.
const RANK: Record<PresenceStatus, number> = { idle: 0, active: 1, call: 2 };

// `client` tells a person's tabs and apps apart, and `seq` numbers each one's sends, so the newer state always wins.
type Meta = {
  userId: string;
  client?: string;
  seq?: number;
  status?: PresenceStatus;
  activeAt?: string;
  callWith?: string;
  platform?: PresencePlatform;
  system?: string;
  location?: string;
};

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
  const { me, users, presence, presenceNow, load } = useWorkspace();
  const { call } = useCall();
  const callWith = computed(() => (call.value?.state === "live" ? call.value.userId : undefined));

  // Where this client runs, for person cards: the system's name at once, its version once known.
  const platform: PresencePlatform = isElectron ? (os === "mac" ? "macos" : "windows") : "web";
  const system = ref(os === "mac" ? "macOS" : os === "win" ? "Windows" : undefined);
  void readSystemVersion().then((version) => version && (system.value = version));
  // "Istanbul, Türkiye", by IP (/api/me/location), read once signed in.
  const location = ref<string>();

  let activeAt = Date.now();
  let touchedAt = 0;
  let locked = false;
  const isActive = () => !locked && Date.now() - activeAt < IDLE_AFTER_MS;
  const active = ref(true);
  const status = computed<PresenceStatus>(() => (callWith.value ? "call" : active.value ? "active" : "idle"));
  const refresh = () => (active.value = isActive());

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

  const tickScript = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${TICK_MS})`], { type: "text/javascript" }));

  // When the heartbeat on its way went out; 0 once answered.
  let heartbeatSentAt = 0;
  supabase.realtime.onHeartbeat((beat) => (heartbeatSentAt = beat === "sent" ? Date.now() : 0));

  // Realtime's own way back from a dead connection, started on purpose: a heartbeat still unanswered when the next one
  // goes out marks every channel errored and replaces the socket, and the channels join again.
  const renewConnection = () => {
    if (!heartbeatSentAt) void supabase.realtime.sendHeartbeat();
    void supabase.realtime.sendHeartbeat();
  };

  // Phoenix 0.4.5 under Realtime doesn't reconnect while the page is hidden (upstream Phoenix 1.8.17 has reconnectWhenHidden
  // for this, Supabase's copy doesn't yet). This socket never counts its page hidden, so Realtime alone reconnects it,
  // hidden or not. Its types don't expose the socket.
  const socket = (supabase.realtime as unknown as { socketAdapter: { getSocket(): object } }).socketAdapter.getSocket();
  Object.defineProperty(socket, "pageHidden", { get: () => false, set: () => {} });

  watch(
    [() => me.value?.org_id, () => me.value?.auth_user_id],
    ([orgId, userId], _, onCleanup) => {
      if (!orgId || !userId) return;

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

      // This client's state goes out on the joined channel, the latest one winning, within Realtime's limit. Each join
      // starts Realtime's count afresh.
      let channel: RealtimeChannel | undefined;
      let sentAts: number[] = [];
      let unsent = false;
      const client = crypto.randomUUID();
      let seq = 0;
      const ownMeta = (): Meta => ({
        userId,
        client,
        seq,
        status: status.value,
        activeAt: new Date(activeAt).toISOString(),
        callWith: callWith.value,
        platform,
        system: system.value,
        location: location.value,
      });
      const send = () => {
        const now = Date.now();
        sentAts = sentAts.filter((at) => now - at < SEND_WINDOW_MS);
        if (!unsent || channel?.state !== "joined" || sentAts.length >= SENDS_PER_WINDOW) return;
        unsent = false;
        sentAts.push(now);
        seq++;
        const sentOn = channel;
        void channel.track(ownMeta()).then((result) => result !== "ok" && channel === sentOn && renewConnection());
      };
      // Realtime passes presence on to the others a second or two later, a broadcast within tens of milliseconds and
      // outside the presence limit: a change also goes out as one, at once. Re-sends of an unchanged state don't.
      const broadcast = () => {
        if (channel?.state !== "joined" || !supabase.realtime.isConnected()) return;
        seq++;
        void channel.send({ type: "broadcast", event: "status", payload: ownMeta() });
      };
      const publish = () => {
        unsent = true;
        broadcast();
        send();
      };

      // What presence holds is who is here; each client's state is its newest from presence or a broadcast. A broadcast
      // only updates a client presence already has, so it never makes anyone appear.
      let received: Meta[] = [];
      const newest = new Map<string, Meta>();
      const isNewer = (meta: Meta) => !!meta.client && (meta.seq ?? 0) > (newest.get(meta.client)?.seq ?? -1);
      const receive = (metas: Meta[]) => {
        received = metas.filter((meta) => meta.client !== client);
        for (const meta of received) if (isNewer(meta)) newest.set(meta.client!, meta);
        for (const known of newest.keys()) if (!received.some((meta) => meta.client === known)) newest.delete(known);
        sync();
      };
      const update = (meta: Meta) => {
        if (!received.some((m) => m.client === meta.client) || !isNewer(meta)) return;
        newest.set(meta.client!, meta);
        sync();
      };

      // One entry per person across their tabs: on a call or active if any tab is, last active at the latest tab.
      // Ids come from the payload, not the key, so clients on older builds are counted too. This client's own state counts
      // at once, without waiting for Realtime to send it back, so a person sees their own change instantly.
      const sync = () => {
        const next: Record<string, Presence> = {};
        const states = received.map((meta) => (meta.client && newest.get(meta.client)) || meta);
        for (const meta of [...states, ownMeta()]) {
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
      };

      // Realtime ends a channel for good on its side (an expired token, a limit): it's joined again a moment later, a
      // different moment for each client, so a closure for many doesn't bring them all back at once.
      let rejoinAt = 0;
      const join = () => {
        const joined = supabase.channel(`workspace:presence:${orgId}`, { config: { presence: { key: userId } } });
        channel = joined;
        joined
          .on("presence", { event: "sync" }, () => receive(Object.values(joined.presenceState<Meta>()).flat()))
          .on("broadcast", { event: "status" }, ({ payload }) => update(payload as Meta))
          // Signed out everywhere on another device. Only a hint: getUser() drops the session only if the server already ended it.
          .on("broadcast", { event: "signout" }, ({ payload }) => payload?.userId === userId && void supabase.auth.getUser())
          // Someone was removed from the organization: everyone's lists refresh, and load() signs out the person it concerns.
          .on("broadcast", { event: "removed" }, () => void load())
          // Runs again after every automatic rejoin, so tracking survives reconnects with a fresh status.
          .subscribe((state) => {
            if (state === "SUBSCRIBED") {
              sentAts = [];
              publish();
              touchLastSeen();
            } else if (state === "CLOSED" && channel === joined) {
              channel = undefined;
              rejoinAt = Date.now() + 1000 + Math.random() * 4000;
            }
          });
      };
      sync();
      join();

      // After a sleep or a network change the connection may have died unnoticed. A moment later, once whatever queued up
      // meanwhile has run, a heartbeat goes out (unless one is on its way); one still unanswered when a live connection
      // would have answered is turned into Realtime's timeout, which reconnects at once rather than at its next heartbeat.
      let checkAt = 0;
      let checking = false;
      const checkConnection = () => {
        checkAt = Date.now() + CHECK_WAIT_MS;
        checking = false;
      };
      const continueCheck = (now: number) => {
        if (!checkAt || now < checkAt) return;
        if (!checking) {
          checking = true;
          if (!heartbeatSentAt) void supabase.realtime.sendHeartbeat();
        } else if (!heartbeatSentAt) {
          checkAt = 0;
        } else if (now - heartbeatSentAt >= CHECK_WAIT_MS) {
          checkAt = 0;
          renewConnection();
        }
      };

      // Desktop app: the computer is about to sleep. The others see this client go now (an untrack, which Realtime counts
      // as a send); it comes back once it runs again, or a little later if the sleep didn't happen.
      let sleptAt = 0;
      const stopSuspendWatch = window.electron?.onSuspend?.(() => {
        touchLastSeen();
        sleptAt = Date.now();
        sentAts.push(sleptAt);
        void channel?.untrack();
      });

      const tick = new Worker(tickScript);
      let tickedAt = Date.now();
      tick.onmessage = () => {
        const now = Date.now();
        continueCheck(now);
        if (now - tickedAt > SLEPT_AFTER_MS) checkConnection();
        tickedAt = now;
        if (sleptAt && now - sleptAt > SLEPT_AFTER_MS) {
          sleptAt = 0;
          publish();
        }
        if (rejoinAt && now >= rejoinAt) {
          rejoinAt = 0;
          join();
        }
        presenceNow.value = now;
        void readSystemInput();
        if (now - (sentAts.at(-1) ?? 0) >= KEEP_EVERY_MS) unsent = true;
        send();
      };
      window.addEventListener("online", checkConnection);
      const stopStatusWatch = watch([status, callWith, system, location], () => {
        sync();
        publish();
      });

      onCleanup(() => {
        stopStatusWatch();
        stopSuspendWatch?.();
        window.removeEventListener("online", checkConnection);
        tick.terminate();
        leaving.forEach(clearTimeout);
        presence.value = {};
        const left = channel;
        channel = undefined;
        if (left) void supabase.removeChannel(left);
      });
    },
    { immediate: true },
  );

  // Coming back to the tab or window counts as input.
  for (const event of INPUT_EVENTS) window.addEventListener(event, onInput, { passive: true });
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && onInput());
  window.addEventListener("focus", onInput);
  window.addEventListener("pagehide", touchLastSeen);
});
