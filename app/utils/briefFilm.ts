// The timeline behind the daily brief's intro film (components/brief/Intro.vue). Each element gets keyframes and the
// whole film is drawn for a moment t, so it can be played from any clock (the music's) and replayed from the start.
// A track writes only the groups its keys name (opacity, transform, blur), so one element can carry several tracks.
type Props = { o: number; x: number; y: number; z: number; s: number; rx: number; b: number; v: number };
type Key = [at: number, props: Partial<Props>, ease?: keyof typeof EASE];
type Track = { el: HTMLElement | SVGElement; own: Record<string, boolean>; draw: Draw; keys: { t: number; p: Props; e: keyof typeof EASE }[] };
type Draw = (el: HTMLElement | SVGElement, p: Props, own: Record<string, boolean>) => void;

const EASE = {
  io: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2),
  out: (x: number) => 1 - (1 - x) ** 4,
  expo: (x: number) => (x >= 1 ? 1 : (1 - 2 ** (-10 * x)) / (1 - 2 ** -10)),
  lin: (x: number) => x,
};
const BASE: Props = { o: 1, x: 0, y: 0, z: 0, s: 1, rx: 0, b: 0, v: 0 };
const GROUPS: Record<string, (keyof Props)[]> = { o: ["o"], t: ["x", "y", "z", "s", "rx"], b: ["b"] };

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// Styles are written only when they change, so a still element costs the browser nothing on each frame
const written = new WeakMap<Element, Record<string, string>>();
export const setFilmStyle = (el: HTMLElement | SVGElement, prop: "opacity" | "visibility" | "transform" | "filter" | "zIndex", value: string) => {
  let last = written.get(el);
  if (!last) written.set(el, (last = {}));
  if (last[prop] === value) return;
  last[prop] = value;
  el.style[prop] = value;
};

const paint: Draw = (el, p, own) => {
  if (own.o) {
    setFilmStyle(el, "opacity", p.o.toFixed(3));
    setFilmStyle(el, "visibility", p.o < 0.003 ? "hidden" : "");
  }
  if (own.t) setFilmStyle(el, "transform", `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,${p.z.toFixed(1)}px) rotateX(${p.rx.toFixed(2)}deg) scale(${p.s.toFixed(4)})`);
  if (own.b) setFilmStyle(el, "filter", p.b > 0.05 ? `blur(${p.b.toFixed(1)}px)` : "");
};

const sample = (keys: Track["keys"], t: number) => {
  if (t <= keys[0]!.t) return keys[0]!.p;
  const i = keys.findIndex((k) => k.t > t);
  if (i < 0) return keys[keys.length - 1]!.p;
  const a = keys[i - 1]!;
  const b = keys[i]!;
  const k = EASE[b.e]((t - a.t) / (b.t - a.t));
  const out = { ...a.p };
  for (const n in a.p) out[n as keyof Props] = a.p[n as keyof Props] + (b.p[n as keyof Props] - a.p[n as keyof Props]) * k;
  return out;
};

export const createFilmTimeline = () => {
  const tracks: Track[] = [];
  const effects: ((t: number) => void)[] = [];

  // Keys carry the previous key's values forward, so a key names only what changes
  const track = (el: HTMLElement | SVGElement | null | undefined, keys: Key[], draw: Draw = paint) => {
    if (!el) return;
    let acc = { ...BASE };
    const own: Record<string, boolean> = {};
    for (const [, p] of keys) for (const k in p) for (const g in GROUPS) if (GROUPS[g]!.includes(k as keyof Props)) own[g] = true;
    tracks.push({ el, own, draw, keys: keys.map(([t, p, e = "io"]) => ((acc = { ...acc, ...p }), { t, p: acc, e })) });
  };
  // Anything not drawn from keys, such as the camera moving through the field of tickets
  const effect = (fn: (t: number) => void) => effects.push(fn);
  const draw = (t: number) => {
    for (const tr of tracks) tr.draw(tr.el, sample(tr.keys, t), tr.own);
    for (const fn of effects) fn(t);
  };
  const clear = () => {
    tracks.length = 0;
    effects.length = 0;
  };
  return { track, effect, draw, clear };
};
