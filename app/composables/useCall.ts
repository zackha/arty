import type { CallDevice, CallIntent } from "~/utils/call";

// One call at a time. Requests go to the callee's inbox `screen:<callee>`; the call itself runs on
// `screen:<callee>:<caller>`, a private channel only those two can join (see can_join_screen_channel).
type CallState = "ringing" | "connecting" | "live" | "declined" | "unanswered" | "ended" | "failed";
type Call = { id: string; userId: string; state: CallState; reply: string; since: number; peer: ReturnType<typeof callPeer>; hangUp: () => void };

// A call that isn't live by then gives up: the request went unanswered, or the other side vanished mid-setup.
const SETUP_TIMEOUT_MS = 60_000;
// How long the closing message ("Görüşme sona erdi.") stays up.
const FAREWELL_MS = 4000;
// What each intent turns on: on the caller's side once connected, on the callee's side when they join.
const CALLER_DEVICES: Record<CallIntent, CallDevice[]> = { talk: ["mic"], video: ["mic", "camera"], screen: [] };
const CALLEE_DEVICES: Record<CallIntent, CallDevice[]> = { talk: ["mic"], video: ["mic", "camera"], screen: ["screen"] };

export const useCall = () => {
  const supabase = useSupabaseClient();
  const { me } = useWorkspace();
  const call = useState<Call | null>("call", () => null);
  // expiresAt: when the caller gives up, so the card can count down and close itself if they vanish.
  const incoming = useState<{ userId: string; intent: CallIntent; expiresAt: number } | null>("call:incoming", () => null);
  const { getPublicUrl } = useFileStorage();
  // The person on the other end, as the desktop app's control strip shows them outside the page: their name as Arty
  // writes it, their photo, and the initials and colours their avatar falls back to.
  const other = useWorkspaceUser(() => call.value?.userId ?? "");
  const otherPerson = (): ElectronControlPerson => {
    const name = other.name.value;
    const { top, bottom, text } = AVATAR_COLORS[avatarHue(name)];
    return { name, photo: getPublicUrl("user-avatars", other.user.value?.avatar_path), initials: avatarInitials(name), colors: [top, bottom, text] };
  };
  const privateChannel = (topic: string) => supabase.channel(topic, { config: { private: true } });
  // A call that has ended only lingers to show its closing message; it doesn't make anyone busy.
  const busy = () => ["ringing", "connecting", "live"].includes(call.value?.state ?? "");

  // What both sides share: the channel, the peer, and how the call ends.
  const begin = (userId: string, topic: string, state: CallState, devicesOnConnect: CallDevice[], onEnd = () => {}) => {
    const id = crypto.randomUUID();
    const current = () => (call.value?.id === id ? call.value : null);
    const channel = privateChannel(topic);
    let over = false;

    // A message state keeps the strip up for a moment; null closes it at once. However it ends, the other side is told.
    const end = (next: CallState | null) => {
      if (!over) {
        over = true;
        clearTimeout(setup);
        peer.close();
        onEnd();
        const told = channel.state === "joined" ? channel.send({ type: "broadcast", event: "hangup", payload: {} }) : Promise.resolve();
        void told.finally(() => supabase.removeChannel(channel));
      }
      if (!current()) return;
      if (!next) return void (call.value = null);
      call.value!.state = next;
      setTimeout(() => current() && (call.value = null), FAREWELL_MS);
    };

    const peer = callPeer(
      channel,
      {
        connected: () => {
          const live = current();
          if (!live || live.state === "live") return;
          live.state = "live";
          live.since = Date.now();
          devicesOnConnect.forEach((device) => void peer.toggle(device));
        },
        failed: () => end(current()?.state === "live" ? "ended" : "failed"),
      },
      otherPerson,
    );
    channel.on("broadcast", { event: "hangup" }, () => end("ended"));
    const setup = setTimeout(() => {
      const pending = current();
      if (pending && pending.state !== "live") end(pending.state === "ringing" ? "unanswered" : "failed");
    }, SETUP_TIMEOUT_MS);

    call.value = { id, userId, state, reply: "", since: 0, peer, hangUp: () => end(null) };
    return { channel, peer, end, current };
  };

  // Caller: ask, then wait for the callee to join, turn it down, or not answer.
  const start = (userId: string, intent: CallIntent) => {
    const myId = me.value?.auth_user_id;
    if (!myId || busy()) return;

    const inbox = privateChannel(`screen:${userId}`);
    const devices = canUseCallDevices() ? CALLER_DEVICES[intent] : [];
    const { channel, end, current } = begin(userId, `screen:${userId}:${myId}`, "ringing", devices, () => {
      // Withdraws the request if it's still on their screen.
      void inbox
        .httpSend("close", { callerId: myId })
        .catch(() => {})
        .finally(() => supabase.removeChannel(inbox));
    });
    let requested = false;

    channel
      .on("broadcast", { event: "declined" }, ({ payload }) => {
        if (current()) current()!.reply = payload.reply ?? "";
        end("declined");
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED" && !requested) {
          requested = true;
          inbox.httpSend("request", { callerId: myId, intent }).catch(() => end("failed"));
        }
        // Once connected, media flows peer to peer; a channel hiccup (it rejoins by itself) no longer matters.
        if (status === "CHANNEL_ERROR" && current()?.state === "ringing") end("failed");
      });
  };

  // Tells my other tabs and devices that a request is taken care of, so they stop ringing too.
  // The channel is my inbox, which listen() keeps open (same topic, same channel).
  const settle = (myId: string, callerId: string) =>
    void privateChannel(`screen:${myId}`)
      .httpSend("close", { callerId })
      .catch(() => {});

  // Callee: join with what was asked for, or silently with everything off.
  const accept = (silent: boolean) => {
    const myId = me.value?.auth_user_id;
    const request = incoming.value;
    incoming.value = null;
    if (!myId || !request) return;
    settle(myId, request.userId);

    const { channel, peer, end, current } = begin(request.userId, `screen:${myId}:${request.userId}`, "connecting", []);
    peer.openLines();
    // Straight from the click: the screen picker only opens from a user gesture.
    const ready = Promise.all((silent ? [] : CALLEE_DEVICES[request.intent]).map((device) => peer.toggle(device)));
    let offered = false;

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED" && !offered) {
        offered = true;
        await ready;
        await peer.negotiate().catch(() => end("failed"));
      }
      if (status === "CHANNEL_ERROR" && current()?.state !== "live") end("failed");
    });
  };

  // Turns a request down, optionally with a quick reply the caller sees.
  const reply = (calleeId: string, callerId: string, text = "") => {
    const channel = privateChannel(`screen:${calleeId}:${callerId}`);
    void channel
      .httpSend("declined", { reply: text })
      .catch(() => {})
      .finally(() => supabase.removeChannel(channel));
  };

  const decline = (text = "") => {
    const myId = me.value?.auth_user_id;
    const request = incoming.value;
    incoming.value = null;
    if (!myId || !request) return;
    reply(myId, request.userId, text);
    settle(myId, request.userId);
  };

  // Requests arrive on my inbox; while I'm busy they're turned down on the spot.
  const listen = (myId: string) =>
    privateChannel(`screen:${myId}`)
      .on("broadcast", { event: "request" }, ({ payload }) => {
        if (!payload.callerId || !payload.intent || payload.callerId === myId) return;
        if (busy() || incoming.value) return reply(myId, payload.callerId, "Şu an başka bir görüşmede.");
        incoming.value = { userId: payload.callerId, intent: payload.intent, expiresAt: Date.now() + SETUP_TIMEOUT_MS };
      })
      .on("broadcast", { event: "close" }, ({ payload }) => {
        if (incoming.value?.userId === payload.callerId) incoming.value = null;
      })
      .subscribe();

  return { call, incoming, start, accept, decline, listen };
};
