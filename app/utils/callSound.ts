// Call sounds made with Web Audio, so there are no files to ship: a soft two-note chime for an incoming
// request, and a quiet ringback while the caller waits. Browsers only allow sound once the person has
// interacted with the page; until then this stays silent rather than failing.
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
  context ??= new AudioContext();
  const ctx = context;
  const { delay, every, volume, notes } = PATTERNS[kind];
  let stopped = false;

  const ring = () => {
    if (stopped || ctx.state !== "running") return;
    for (const [frequency, start, length] of notes) note(ctx, frequency, ctx.currentTime + start, length, volume);
  };
  // The first note waits for both the delay and the audio engine to be ready, then the pattern repeats.
  let timer: ReturnType<typeof setInterval> | undefined;
  const wait = new Promise((resolve) => setTimeout(resolve, delay * 1000));
  void Promise.all([ctx.resume(), wait]).then(
    () => {
      if (stopped) return;
      ring();
      timer = setInterval(ring, every * 1000);
    },
    () => {},
  );
  return () => {
    stopped = true;
    clearInterval(timer);
  };
};
