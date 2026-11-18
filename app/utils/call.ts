// Calls between two people over WebRTC, signalled on a private Realtime channel.
export type CallIntent = "talk" | "video" | "screen";
export type CallDevice = "screen" | "mic" | "camera";

export const CALL_INTENTS = [
  { id: "talk", icon: "i-heroicons-phone-solid", label: "Konuş" },
  { id: "video", icon: "i-heroicons-video-camera-solid", label: "Görüntülü" },
  { id: "screen", icon: "i-heroicons-tv-solid", label: "Ekranı izle" },
] as const;

export const CALL_DEVICES = [
  { id: "screen", icon: "tv.fill", iconOff: "tv.slash.fill", turnOn: "Ekranı paylaş", turnOff: "Ekranı kapat" },
  { id: "mic", icon: "microphone.fill", iconOff: "microphone.slash.fill", turnOn: "Mikrofonu aç", turnOff: "Mikrofonu kapat" },
  { id: "camera", icon: "video.fill", iconOff: "video.slash.fill", turnOn: "Kamerayı aç", turnOff: "Kamerayı kapat" },
] as const;

// Phones can't share a screen. The desktop app shares through its own picker (electron/main.cjs, ScreenPicker).
export const canUseCallDevices = () => import.meta.client && Boolean(navigator.mediaDevices?.getUserMedia);
export const canShareScreen = () => canUseCallDevices() && Boolean(navigator.mediaDevices.getDisplayMedia);
// Whether a call can be asked of someone with this presence status. They need to be online and not already on a call,
// which would only get an automatic "busy" reply; talking and video also need a mic and camera here, watching a screen doesn't.
export const canCall = (intent: CallIntent, status?: PresenceStatus) => Boolean(status) && status !== "call" && (intent === "screen" || canUseCallDevices());

// Which transceiver carries each device: created in this order on both ends, so the m-line order tells them apart.
const CALL_LINES = { screen: ["video", 0], mic: ["audio", 0], camera: ["video", 1] } as const;
const SCREEN_BITRATE = 6_000_000;
const SCREEN_FRAME_RATE = 30;
// While their screen is controlled it goes for speed over sharpness: at most this wide, and this smooth. Smooth frames
// need more bits: at 6 Mbps, a scrolling screen's frames queued for 30 ms before they could leave.
const CONTROLLED_SCREEN_WIDTH = 1920;
const CONTROLLED_FRAME_RATE = 60;
const CONTROLLED_BITRATE = 15_000_000;

// Screen control: whoever watches a shared screen moves its pointer and types on its keyboard, allowed each time by the
// person sharing it. Only Arty's Windows app can be controlled (window.electron.control), whose main process asks on a
// strip of its own and turns each event into real input. Requests and input go over the call's data channel.
// The viewer asks and lets go ("end"); the sharer allows, turns down, or takes it back ("revoke").
type ControlState = "off" | "asking" | "on";
// Pointer moves carry a number, so a move overtaken by a later one is dropped.
type ControlMove = Extract<ElectronControlInput, { type: "move" }> & { seq: number };
type ControlInput = Exclude<ElectronControlInput, { type: "move" }> | ControlMove;
type ControlMessage = { type: "ask" } | { type: "end" } | { type: "grant" } | { type: "deny" } | { type: "revoke" } | ControlInput;
// A request nobody answers by then counts as turned down.
const CONTROL_ASK_MS = 30_000;
// The buttons and their bits in MouseEvent.buttons.
export const CONTROL_BUTTONS = [
  ["left", 1],
  ["right", 2],
  ["middle", 4],
] as const;
const LONE_KEYS = ["Shift", "Control", "Alt", "Meta", "AltGraph", "CapsLock"];

// Where a pointer event falls on the shared screen, 0 to 1 across and down, kept to its edges; inside is false over the
// bands object-contain leaves around it.
export const controlPoint = (event: MouseEvent, video: HTMLVideoElement) => {
  const box = video.getBoundingClientRect();
  const scale = Math.min(box.width / video.videoWidth, box.height / video.videoHeight);
  const x = (event.clientX - box.left - (box.width - video.videoWidth * scale) / 2) / (video.videoWidth * scale);
  const y = (event.clientY - box.top - (box.height - video.videoHeight * scale) / 2) / (video.videoHeight * scale);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const point = { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
  return { ...point, inside: point.x === x && point.y === y };
};

// Keys as the other computer should get them, for one control: a character as text, whatever its keyboard's layout
// (AltGr's characters too, and a Mac's Option ones when optionTypes); anything else, or a character with Ctrl, Cmd or
// Alt, as a key with its modifiers. Cmd counts as Ctrl, so a Mac's shortcuts do the same on Windows. Space stays a key,
// which buttons and checkboxes answer to.
// A key is let go of as it was pressed, found by the physical key: Ctrl let go of before the C of Ctrl+C, or Shift turning
// "c" into "C", would otherwise leave it held down there.
type ControlKey = Extract<ElectronControlInput, { type: "key" }>;
export const controlKeyboard = (optionTypes: boolean) => {
  const pressed = new Map<string, Pick<ControlKey, "key" | "mods">>();
  const up = (press: Pick<ControlKey, "key" | "mods">): ControlKey => ({ type: "key", ...press, down: false });
  return (event: KeyboardEvent): ElectronControlInput[] => {
    if (event.isComposing || LONE_KEYS.includes(event.key)) return [];
    const held = pressed.get(event.code);
    if (event.type === "keyup") {
      pressed.delete(event.code);
      return held ? [up(held)] : [];
    }
    const character = [...event.key].length === 1 && event.key !== " ";
    const typesWithAlt = event.getModifierState("AltGraph") || (optionTypes && character && event.altKey && !event.ctrlKey && !event.metaKey);
    const mods = [
      !typesWithAlt && (event.ctrlKey || event.metaKey) && ("control" as const),
      event.shiftKey && ("shift" as const),
      !typesWithAlt && event.altKey && ("alt" as const),
    ].filter((mod) => mod !== false);
    if (character && mods.every((mod) => mod === "shift")) return [{ type: "text", text: event.key }];
    const press = { key: event.key, mods };
    // A repeat with other modifiers (Shift let go of while A repeats) first lets go of the press it replaces.
    const replaced = held && (held.key !== press.key || held.mods.join() !== press.mods.join()) ? [up(held)] : [];
    // A Mac sends no key up for a key pressed with Cmd held: such a press goes as a tap.
    if (event.metaKey) {
      pressed.delete(event.code);
      return [...replaced, { type: "key", ...press, down: true }, up(press)];
    }
    pressed.set(event.code, press);
    return [...replaced, { type: "key", ...press, down: true }];
  };
};

// The wheel in pixels; Firefox may count lines, three to a notch.
export const controlWheel = (event: WheelEvent): ElectronControlInput => {
  const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 100 / 3 : 1;
  return { type: "wheel", dx: event.deltaX * unit, dy: event.deltaY * unit };
};

type Channel = ReturnType<ReturnType<typeof useSupabaseClient>["channel"]>;

// One side of a call. Screen, mic and camera each have a line from the start, so any of them can come and go
// without renegotiating. The callee offers once its side is ready; the caller answers. other is the person on the
// other end, for the control strip and for saying they turned control down.
export const callPeer = (channel: Channel, on: { connected: () => void; failed: () => void }, other: () => ElectronControlPerson) => {
  const pc = new RTCPeerConnection();
  const iceServers = $fetch<RTCIceServer[]>("/api/screen/ice-servers").catch(() => []);
  const send = (event: string, payload: object = {}) => channel.send({ type: "broadcast", event, payload });
  // controllable: the screen is shared whole from the Windows app, so it can be controlled.
  const media = reactive({
    screen: null as MediaStream | null, // the other side's screen
    voice: null as MediaStream | null, // the other side's mic
    face: null as MediaStream | null, // the other side's camera
    mine: { screen: false, mic: false, camera: false, controllable: false },
    theirs: { screen: false, mic: false, camera: false, controllable: false },
  });
  // Screen control both ways: mine is them controlling my screen, theirs is me controlling theirs.
  const control = reactive({ mine: "off" as ControlState, theirs: "off" as ControlState });
  const desktop = window.electron?.control;
  // Made with the same id on both sides before the first offer, so it needs no signalling of its own.
  const wire = pc.createDataChannel("control", { negotiated: true, id: 0 });
  // Pointer moves also go on one of their own that never waits for a lost or late message: only the latest matters.
  const moves = pc.createDataChannel("moves", { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });

  const line = (device: CallDevice) => {
    const [kind, index] = CALL_LINES[device];
    return pc.getTransceivers().filter((t) => t.receiver.track.kind === kind)[index];
  };
  // VP9 keeps text and sharp edges far cleaner than the default VP8, and the default ~2.5 Mbps cap blurs a
  // Retina screen. Congestion control still lowers the rate on a weak connection.
  const tuneScreenLine = () => {
    const transceiver = line("screen")!;
    const codecs = RTCRtpReceiver.getCapabilities("video")?.codecs ?? [];
    const vp9 = codecs.filter((codec) => codec.mimeType === "video/VP9");
    if (vp9.length) transceiver.setCodecPreferences([...vp9, ...codecs.filter((codec) => !vp9.includes(codec))]);
    const params = transceiver.sender.getParameters();
    if (!params.encodings[0]) return;
    params.encodings[0].maxBitrate = SCREEN_BITRATE;
    void transceiver.sender.setParameters(params).catch(() => {});
  };
  const openLines = () => {
    for (const device of ["screen", "mic", "camera"] as const) (line(device) ?? pc.addTransceiver(CALL_LINES[device][0])).direction = "sendrecv";
    tuneScreenLine();
  };

  // ICE candidates can arrive before the offer or answer they belong to; they wait until it is applied.
  const held: RTCIceCandidateInit[] = [];
  const add = (candidate: RTCIceCandidateInit) => void pc.addIceCandidate(candidate).catch(() => {});
  const setRemote = async (sdp: RTCSessionDescriptionInit) => {
    await pc.setRemoteDescription(sdp);
    held.splice(0).forEach(add);
  };

  const negotiate = async (offer?: RTCSessionDescriptionInit) => {
    pc.setConfiguration({ iceServers: await iceServers });
    if (offer) {
      await setRemote(offer);
      openLines();
    }
    await pc.setLocalDescription();
    await send(offer ? "answer" : "offer", { sdp: pc.localDescription });
  };

  const sendDevices = () => channel.state === "joined" && void send("devices", { ...media.mine });

  pc.onicecandidate = ({ candidate }) => candidate && void send("ice", { candidate });
  pc.ontrack = ({ track, transceiver }) => {
    const stream = new MediaStream([track]);
    if (transceiver === line("mic")) media.voice = stream;
    else if (transceiver === line("camera")) media.face = stream;
    else media.screen = stream;
  };
  pc.onconnectionstatechange = () => {
    // Their key and button releases can't come through while the connection is down.
    if (pc.connectionState === "disconnected" && control.mine === "on") desktop?.input({ type: "release" });
    if (pc.connectionState === "connected") {
      sendDevices();
      on.connected();
    }
    if (pc.connectionState === "failed") on.failed();
  };

  channel
    .on("broadcast", { event: "ice" }, ({ payload }) => (pc.remoteDescription ? add(payload.candidate) : held.push(payload.candidate)))
    .on("broadcast", { event: "offer" }, ({ payload }) => void negotiate(payload.sdp).catch(on.failed))
    .on("broadcast", { event: "answer" }, ({ payload }) => void setRemote(payload.sdp).catch(on.failed))
    .on("broadcast", { event: "devices" }, ({ payload }) => {
      Object.assign(media.theirs, payload);
      if (!media.theirs.controllable) endControl("theirs", false);
    });

  const tell = (message: ControlMessage) => {
    if (wire.readyState !== "open") return false;
    wire.send(JSON.stringify(message));
    return true;
  };
  let asking: ReturnType<typeof setTimeout> | undefined;

  // Ends control one way, telling the other side unless it was the one to end it.
  const endControl = (side: "mine" | "theirs", tellThem = true) => {
    if (control[side] === "off") return;
    control[side] = "off";
    if (side === "mine") desktop?.end();
    else clearTimeout(asking);
    if (tellThem) tell({ type: side === "mine" ? "revoke" : "end" });
  };

  // Mine: asked, the desktop app puts the question on my screen and says what I chose there.
  const answer = async () => {
    if (!desktop || !media.mine.controllable || control.mine !== "off") return void tell({ type: "deny" });
    control.mine = "asking";
    const allowed = await desktop.ask(other()).catch(() => false);
    // They gave up, or the call or the screen ended, meanwhile.
    if (control.mine !== "asking") return;
    control.mine = allowed ? "on" : "off";
    tell({ type: allowed ? "grant" : "deny" });
  };
  // The strip's "Geri al", the shortcut, or the shared screen gone.
  const stopHearingEnd = desktop?.onEnd(() => endControl("mine"));

  // Theirs: ask, then hear back or give up.
  const askControl = () => {
    if (control.theirs !== "off" || !media.theirs.controllable || !tell({ type: "ask" })) return;
    control.theirs = "asking";
    asking = setTimeout(() => refused(true), CONTROL_ASK_MS);
  };
  const refused = (tellThem: boolean) => {
    if (control.theirs !== "asking") return;
    endControl("theirs", tellThem);
    push.error(`${other().name} kontrolü vermedi.`);
  };
  // Input goes in order on the control channel; a move sent there (the one before a click) is numbered like the rest.
  let movesSent = 0;
  const sendInput = (input: ElectronControlInput) => control.theirs === "on" && tell(input.type === "move" ? { ...input, seq: ++movesSent } : input);
  // The pointer moving, on the moves channel. While the move before is still queued (a slow or busy link), the new one
  // waits instead, and only the latest waiting one goes once the queue is empty: the pointer there jumps to where mine
  // is, never trailing through where it was.
  let waitingMove: ControlMove | null = null;
  const sendWaitingMove = () => {
    if (waitingMove && control.theirs === "on" && moves.readyState === "open") moves.send(JSON.stringify(waitingMove));
    waitingMove = null;
  };
  moves.onbufferedamountlow = sendWaitingMove;
  const sendMove = (x: number, y: number) => {
    if (control.theirs !== "on") return;
    waitingMove = { type: "move", x, y, seq: ++movesSent };
    if (!moves.bufferedAmount) sendWaitingMove();
  };

  // Their input on my screen: the desktop app checks each event before acting on it. A move from the moves channel
  // older than the last one is dropped; one from the control channel always goes, as it puts the pointer where the
  // click after it lands.
  let lastMove = 0;
  const applyInput = (input: ControlInput) => {
    if (control.mine !== "on") return;
    if (input.type !== "move") return desktop?.input(input);
    if (input.seq > lastMove) lastMove = input.seq;
    desktop?.input({ type: "move", x: input.x, y: input.y });
  };
  const parse = (data: string) => {
    try {
      const message = JSON.parse(data);
      return typeof message?.type === "string" ? (message as ControlMessage) : null;
    } catch {
      return null;
    }
  };
  moves.onmessage = ({ data }) => {
    const message = parse(data);
    if (message?.type === "move" && message.seq > lastMove) applyInput(message);
  };

  wire.onmessage = ({ data }) => {
    const message = parse(data);
    if (!message) return;
    if (message.type === "ask") return void answer();
    if (message.type === "end") return endControl("mine", false);
    if (message.type === "deny") return refused(false);
    if (message.type === "revoke") return endControl("theirs", false);
    if (message.type === "grant") {
      if (control.theirs !== "asking") return;
      clearTimeout(asking);
      control.theirs = "on";
      return;
    }
    applyInput(message);
  };
  wire.onclose = () => {
    endControl("mine", false);
    endControl("theirs", false);
  };

  // While controlled, my screen is sent smaller and smoother instead of sharp: moving and scrolling stay fluid there, and
  // frames don't queue up behind slow ones. Back to sharp text once control ends, also with the screen already off, so
  // the next share starts sharp. One change at a time: the sender refuses a second setParameters while one is pending,
  // and control can end right after it starts.
  let tuning = Promise.resolve();
  const tuneMyScreen = (controlled: boolean) => (tuning = tuning.then(() => applyScreenTuning(controlled)).catch(() => {}));
  const applyScreenTuning = async (controlled: boolean) => {
    const sender = line("screen")?.sender;
    if (!sender) return;
    const track = sender.track;
    if (track) {
      track.contentHint = controlled ? "motion" : "detail";
      await track.applyConstraints({ frameRate: controlled ? CONTROLLED_FRAME_RATE : SCREEN_FRAME_RATE }).catch(() => {});
    }
    const params = sender.getParameters();
    const encoding = params.encodings[0];
    if (!encoding) return;
    encoding.scaleResolutionDownBy = controlled && track ? Math.max(1, (track.getSettings().width ?? 0) / CONTROLLED_SCREEN_WIDTH) : 1;
    encoding.maxFramerate = controlled ? CONTROLLED_FRAME_RATE : SCREEN_FRAME_RATE;
    encoding.maxBitrate = controlled ? CONTROLLED_BITRATE : SCREEN_BITRATE;
    params.degradationPreference = controlled ? "maintain-framerate" : "maintain-resolution";
    await sender.setParameters(params).catch(() => {});
  };
  // While I control theirs, it is shown as soon as it arrives, without the receiver holding frames back to smooth it.
  const stopTuning = watch(
    () => [control.mine === "on", control.theirs === "on"] as const,
    ([mine, theirs], previous) => {
      if (mine !== previous?.[0]) {
        lastMove = 0;
        void tuneMyScreen(mine);
      }
      const receiver = line("screen")?.receiver;
      if (receiver && theirs !== previous?.[1]) receiver.jitterBufferTarget = theirs ? 0 : null;
    },
  );

  // Text stays sharp on a weak connection (frames drop instead of resolution), and the browser's own
  // "Stop sharing" button only turns the screen off.
  const prepareScreen = (track: MediaStreamTrack) => {
    track.contentHint = "detail";
    track.onended = () => media.mine.screen && void toggle("screen");
    return track;
  };
  const capture = (device: CallDevice) => {
    if (device === "screen") return navigator.mediaDevices.getDisplayMedia({ video: { frameRate: SCREEN_FRAME_RATE } });
    // Without a size Chrome opens the camera at 640×480; "ideal" lets cameras without 720p fall back.
    return navigator.mediaDevices.getUserMedia(device === "mic" ? { audio: true } : { video: { width: { ideal: 1280 }, height: { ideal: 720 } } });
  };

  // One switch at a time per device, so a double click can't open a second one that never gets released.
  const switching = new Set<CallDevice>();
  const toggle = async (device: CallDevice) => {
    if (switching.has(device)) return;
    switching.add(device);
    const on = !media.mine[device];
    try {
      line(device)?.sender.track?.stop();
      let track = on ? (await capture(device)).getTracks()[0]! : null;
      if (pc.signalingState === "closed") return track?.stop();
      if (track && device === "screen") track = prepareScreen(track);
      await line(device)?.sender.replaceTrack(track);
      media.mine[device] = on;
      // A new screen is asked about anew; turning it off ends control of it.
      if (device === "screen") {
        media.mine.controllable = on && (await desktop?.available().catch(() => false)) === true;
        if (!on) endControl("mine");
      }
      sendDevices();
    } catch {
      // Closing the screen picker is a normal "never mind"; a blocked mic or camera needs saying.
      if (device === "mic") push.error("Mikrofona erişilemedi.");
      if (device === "camera") push.error("Kameraya erişilemedi.");
    } finally {
      switching.delete(device);
    }
  };

  const close = () => {
    endControl("mine", false);
    endControl("theirs", false);
    stopHearingEnd?.();
    stopTuning();
    pc.getSenders().forEach((sender) => sender.track?.stop());
    pc.close();
  };

  return { media, control, openLines, negotiate, toggle, askControl, releaseControl: () => endControl("theirs"), sendInput, sendMove, close };
};
