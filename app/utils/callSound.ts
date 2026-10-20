// Call sounds made with Web Audio, so there are no files to ship: a soft two-note chime for an incoming
// request, and a quiet ringback while the caller waits. Browsers keep audio off until the page gets its
// first click or key press: before that a call stays silent, and it starts ringing as soon as one happens.
const PATTERNS = {
  // [frequency Hz, start s, length s] per note, repeated every `every` seconds after a first `delay`.
  incoming: {
    delay: 0,
    every: 2.4,
    volume: 0.16,
    notes: [
      [659.25, 0, 0.2],
      [880, 0.22, 0.32],
    ],
  },
  // Starts a beat after pressing call, as if the other side has just begun to ring.
  ringback: { delay: 1, every: 3, volume: 0.06, notes: [[440, 0, 1]] },
} as const;

let context: AudioContext | undefined;
const audio = () => (context ??= new AudioContext());

// Wakes the audio engine on the page's first click or key press, so it's ready before any call comes in.
export const prepareCallSound = () => {
  if (!import.meta.client || !window.AudioContext) return;
  const wake = () => {
    void audio()
      .resume()
      .then(() => {
        window.removeEventListener("pointerdown", wake, true);
        window.removeEventListener("keydown", wake, true);
      })
      .catch(() => {});
  };
  window.addEventListener("pointerdown", wake, true);
  window.addEventListener("keydown", wake, true);
};

const note = (ctx: AudioContext, frequency: number, at: number, length: number, volume: number) => {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = frequency;
  // A short fade in and out, so the notes don't click.
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.02);
  gain.gain.setValueAtTime(volume, at + length - 0.06);
  gain.gain.linearRampToValueAtTime(0, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length);
};

// Starts a call sound and returns the function that stops it.
export const playCallSound = (kind: keyof typeof PATTERNS) => {
  if (!import.meta.client || !window.AudioContext) return () => {};
  const ctx = audio();
  const { delay, every, volume, notes } = PATTERNS[kind];
  let stopped = false;

  // Still asleep (no click yet)? Ask again on every beat; the moment the page is touched it rings at once.
  const ring = () => {
    if (stopped) return;
    if (ctx.state !== "running") return void ctx.resume().catch(() => {});
    for (const [frequency, start, length] of notes) note(ctx, frequency, ctx.currentTime + start, length, volume);
  };
  let timer: ReturnType<typeof setInterval> | undefined;
  const beat = () => {
    clearInterval(timer);
    ring();
    timer = setInterval(ring, every * 1000);
  };
  const first = setTimeout(beat, delay * 1000);
  const woke = () => ctx.state === "running" && timer && beat();
  ctx.addEventListener("statechange", woke);
  void ctx.resume().catch(() => {});
  return () => {
    stopped = true;
    clearTimeout(first);
    clearInterval(timer);
    ctx.removeEventListener("statechange", woke);
  };
};
