// The music under the daily brief's intro film (components/brief/Intro.vue), made in the browser: felt piano,
// strings, a soft pulse and the film's sound cues, at 60 BPM so each bar is 4 seconds and the scenes land on bars.
// D · Bm9 · Gmaj9 · Asus→A · D/F# · Gmaj9 · Em9 · Asus→A · Gadd9 (a breath, over the app) · a beat of silence ·
// Dmaj9 at the title.
const CHORDS: [at: number, dur: number, notes: number[], vol: number, cut0: number, cut1: number, rel?: number][] = [
  [0, 4.1, [50, 57, 62, 64, 66], 0.01, 600, 900],
  [4, 4.1, [47, 50, 54, 57, 61], 0.012, 900, 1200],
  [8, 4.1, [43, 50, 54, 57, 59], 0.013, 1200, 1500],
  [12, 2.1, [45, 52, 57, 59, 62], 0.014, 1500, 1700],
  [14, 2.1, [45, 52, 57, 61, 64], 0.015, 1700, 1900],
  [16, 4.1, [42, 50, 57, 62, 64, 66], 0.015, 1800, 2100],
  [20, 4.1, [43, 50, 55, 59, 62, 66], 0.016, 2000, 2300],
  [24, 4.1, [40, 52, 55, 59, 62, 66], 0.017, 2200, 2500],
  [28, 1.9, [45, 52, 57, 59, 62], 0.018, 2400, 2700],
  [29.87, 2.2, [45, 52, 57, 61, 64, 69], 0.019, 2600, 2900],
  [32, 6.3, [43, 50, 57, 59, 62], 0.012, 1600, 1100, 0.05],
];
const BASS: [at: number, dur: number, note: number, vol?: number][] = [
  [12, 4, 33, 0.07],
  [16, 4.1, 30],
  [20, 4.1, 31],
  [24, 4.1, 28],
  [28, 1.9, 33],
  [29.87, 2.13, 33],
];
const ARPS: [at: number, notes: number[]][] = [
  [4, [62, 66, 69, 73]],
  [8, [62, 66, 69, 71]],
  [12, [64, 69, 71, 74]],
  [14, [64, 69, 73, 76]],
  [16, [66, 69, 74, 76]],
  [20, [67, 71, 74, 78]],
  [24, [66, 67, 71, 74]],
  [28, [69, 73, 76, 81]],
  [29.36, []],
];
const LEVEL = 0.85;

export const createBriefMusic = () => {
  const ctx = new AudioContext({ latencyHint: "playback" });
  const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);
  const gain = (v: number) => new GainNode(ctx, { gain: v });
  const filter = (type: BiquadFilterType, frequency: number, Q = 0.7) => new BiquadFilterNode(ctx, { type, frequency, Q });
  const comp = (threshold: number, ratio: number, attack: number, release: number) => new DynamicsCompressorNode(ctx, { threshold, ratio, attack, release });

  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  noiseBuf.getChannelData(0).forEach((_, i, d) => (d[i] = Math.random() * 2 - 1));
  const noise = (t: number, dur: number) => {
    const s = new AudioBufferSourceNode(ctx, { buffer: noiseBuf, loop: true });
    s.start(t, Math.random());
    s.stop(t + dur);
    return s;
  };

  // Master: a gentle high shelf, glue and a limiter; a reverb with a short pre-delay and a damped return
  const master = gain(LEVEL);
  master
    .connect(filter("highshelf", 8000))
    .connect(comp(-18, 2.5, 0.02, 0.25))
    .connect(comp(-2, 20, 0.002, 0.1))
    .connect(ctx.destination);
  const len = ctx.sampleRate * 5;
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.3;
  }
  const revIn = gain(1);
  revIn
    .connect(new DelayNode(ctx, { delayTime: 0.03 }))
    .connect(new ConvolverNode(ctx, { buffer: ir }))
    .connect(filter("lowpass", 5500))
    .connect(gain(0.55))
    .connect(master);

  // Each playing has its own channels, so playing again silences the last one
  type Run = { dry: GainNode; wet: GainNode; pad: GainNode; echo: GainNode };
  let run: Run | null = null;
  const newRun = (): Run => {
    const r = { dry: gain(1), wet: gain(1), pad: gain(1), echo: gain(1) };
    r.dry.connect(master);
    r.wet.connect(revIn);
    r.pad.connect(r.dry);
    r.pad.connect(gain(0.8)).connect(r.wet);
    const d = new DelayNode(ctx, { delayTime: 0.75, maxDelayTime: 2 });
    const lp = filter("lowpass", 2800);
    const ew = gain(0.45);
    r.echo.connect(d).connect(lp);
    lp.connect(gain(0.3)).connect(d);
    lp.connect(ew);
    ew.connect(r.dry);
    ew.connect(r.wet);
    return r;
  };
  const send = (r: Run, node: AudioNode, wet = 0.6, p = 0) => {
    const pn = new StereoPannerNode(ctx, { pan: p });
    node.connect(pn);
    pn.connect(r.dry);
    pn.connect(gain(wet)).connect(r.wet);
  };

  // Felt piano: a few partials, a closing filter and a light hammer
  const piano = (r: Run, m: number, t: number, vel: number, p = (m - 70) / 40) => {
    const f = mtof(m);
    const dur = Math.min(5, Math.max(1.6, 2.4 + (80 - m) * 0.07));
    const out = gain(0);
    const lp = filter("lowpass", Math.min(9000, f * 8));
    lp.frequency.setValueAtTime(Math.min(9000, f * 8), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(500, f * 1.6), t + dur * 0.7);
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(vel, t + 0.004);
    out.gain.exponentialRampToValueAtTime(vel * 0.35, t + 0.3);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const [h, a] of [
      [1, 1],
      [2.0013, 0.4],
      [3.004, 0.15],
      [4.01, 0.06],
    ] as const) {
      const o = new OscillatorNode(ctx, { frequency: f * h });
      o.connect(gain(a)).connect(lp);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
    const hg = gain(0);
    hg.gain.setValueAtTime(vel * 0.12, t);
    hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    noise(t, 0.04)
      .connect(filter("bandpass", Math.min(8000, f * 3), 2))
      .connect(hg)
      .connect(out);
    lp.connect(out);
    send(r, out, 0.65, p);
    if (m >= 72) out.connect(gain(0.22)).connect(r.echo);
  };
  // Strings: three voices, a light vibrato, a filter that opens slowly
  const strings = (r: Run, notes: number[], t: number, dur: number, vol: number, c0: number, c1: number, rel = 0.6) =>
    notes.forEach((m, i) => {
      const lp = filter("lowpass", c0);
      const g = gain(0);
      const lfo = new OscillatorNode(ctx, { frequency: 4.6 + i * 0.3 });
      const depth = gain(5);
      lp.frequency.setValueAtTime(c0, t);
      lp.frequency.linearRampToValueAtTime(c1, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(1.6, dur * 0.5));
      g.gain.setValueAtTime(vol, t + dur);
      g.gain.setTargetAtTime(0, t + dur, rel);
      lfo.connect(depth);
      lfo.start(t);
      lfo.stop(t + dur + rel * 6);
      for (const detune of [-10, 0, 10]) {
        const o = new OscillatorNode(ctx, { type: "sawtooth", frequency: mtof(m), detune });
        depth.connect(o.detune);
        o.connect(lp);
        o.start(t);
        o.stop(t + dur + rel * 6);
      }
      lp.connect(g)
        .connect(new StereoPannerNode(ctx, { pan: (i % 2 ? 1 : -1) * 0.35 }))
        .connect(r.pad);
    });
  const sub = (r: Run, m: number, t: number, dur: number, vol = 0.13) => {
    const o = new OscillatorNode(ctx, { frequency: mtof(m) });
    const g = gain(0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.5);
    g.gain.setValueAtTime(vol, t + dur - 0.2);
    g.gain.setTargetAtTime(0, t + dur - 0.2, 0.2);
    o.connect(g).connect(r.dry);
    o.start(t);
    o.stop(t + dur + 1.5);
  };
  // A soft kick that ducks the strings for a moment
  const kick = (r: Run, t: number, vol: number) => {
    const o = new OscillatorNode(ctx);
    const g = gain(0);
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g).connect(r.dry);
    o.start(t);
    o.stop(t + 0.5);
    r.pad.gain.setValueAtTime(1, t);
    r.pad.gain.linearRampToValueAtTime(0.6, t + 0.02);
    r.pad.gain.setTargetAtTime(1, t + 0.05, 0.12);
  };
  const hat = (r: Run, t: number, vol: number) => {
    const g = gain(0);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    noise(t, 0.06).connect(filter("highpass", 8000)).connect(g);
    send(r, g, 0.2, 0.3);
  };
  const whoosh = (r: Run, t: number, dur: number, p0: number, p1: number) => {
    const bp = filter("bandpass", 250, 0.9);
    const g = gain(0);
    const pn = new StereoPannerNode(ctx, { pan: p0 });
    bp.frequency.setValueAtTime(250, t);
    bp.frequency.exponentialRampToValueAtTime(3200, t + dur * 0.6);
    bp.frequency.exponentialRampToValueAtTime(500, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + dur * 0.6);
    g.gain.linearRampToValueAtTime(0, t + dur);
    pn.pan.setValueAtTime(p0, t);
    pn.pan.linearRampToValueAtTime(p1, t + dur);
    noise(t, dur).connect(bp).connect(g).connect(pn);
    pn.connect(r.dry);
    pn.connect(gain(0.6)).connect(r.wet);
  };
  const riser = (r: Run, t: number, dur: number) => {
    const bp = filter("bandpass", 300, 1.2);
    const g = gain(0);
    bp.frequency.setValueAtTime(300, t);
    bp.frequency.exponentialRampToValueAtTime(7000, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.11, t + dur - 0.03);
    g.gain.linearRampToValueAtTime(0, t + dur);
    noise(t, dur).connect(bp).connect(g);
    send(r, g, 0.5);
  };
  const blip = (r: Run, t: number, freq: number, vol: number, dur: number, band: number) => {
    const o = new OscillatorNode(ctx, { frequency: freq });
    const og = gain(0);
    og.gain.setValueAtTime(vol, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(og);
    send(r, og, 0.3);
    o.start(t);
    o.stop(t + dur + 0.01);
    const ng = gain(0);
    ng.gain.setValueAtTime(vol * 2.5, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.6);
    noise(t, dur)
      .connect(filter("bandpass", band, 3))
      .connect(ng);
    send(r, ng, 0.3);
  };
  // The title: a low hit, a chord that opens, a thin shimmer on top, then a slow fade
  const finale = (r: Run, t: number) => {
    const o = new OscillatorNode(ctx);
    const g = gain(0);
    o.frequency.setValueAtTime(72, t);
    o.frequency.exponentialRampToValueAtTime(30, t + 1.6);
    g.gain.setValueAtTime(0.7, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
    o.connect(g).connect(r.dry);
    o.start(t);
    o.stop(t + 3.7);
    const ng = gain(0);
    ng.gain.setValueAtTime(0.22, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    noise(t, 2.2).connect(filter("lowpass", 320)).connect(ng);
    send(r, ng, 1);
    strings(r, [38, 45, 50, 54, 57, 64, 66], t, 7, 0.02, 800, 3200, 2);
    sub(r, 38, t, 7, 0.15);
    for (const m of [50, 57, 66, 76]) piano(r, m, t + 0.01, 0.06);
    for (const [d, m] of [
      [1.2, 81],
      [2.2, 78],
      [3.2, 74],
      [4.8, 86],
    ] as const)
      piano(r, m, t + d, 0.055);
    for (const m of [86, 93]) {
      const s = new OscillatorNode(ctx, { frequency: mtof(m) });
      const sg = gain(0);
      sg.gain.setValueAtTime(0, t);
      sg.gain.linearRampToValueAtTime(0.006, t + 2.5);
      sg.gain.setTargetAtTime(0, t + 5, 1.2);
      s.connect(sg);
      send(r, sg, 1, m === 86 ? -0.4 : 0.4);
      s.start(t);
      s.stop(t + 10);
    }
    for (const gg of [r.dry, r.wet]) {
      gg.gain.setValueAtTime(1, t + 6.5);
      gg.gain.linearRampToValueAtTime(0, t + 12);
    }
  };

  const score = (r: Run, T: number) => {
    const hum = (a: number) => (Math.random() * 2 - 1) * a;
    for (const [d, m, v] of [
      [0.47, 74, 0.08],
      [2.16, 81, 0.07],
      [2.87, 78, 0.06],
      [3.53, 76, 0.05],
    ] as const)
      piano(r, m, T + d, v);
    blip(r, T + 2, 1400, 0.05, 0.03, 2600); // the clock turning to 09:00
    for (const [at, dur, notes, vol, c0, c1, rel] of CHORDS) strings(r, notes, T + at, dur, vol, c0, c1, rel);
    for (const [at, dur, m, vol] of BASS) sub(r, m, T + at, dur, vol);
    // Eighths, sparse at first and fuller as the film goes; an empty entry is a rest
    ARPS.slice(0, -1).forEach(([at, notes], i) => {
      if (!notes.length) return;
      const end = ARPS[i + 1]![0];
      const mask = at < 16 ? [1, 0, 1, 1, 0, 1, 0, 1] : at < 28 ? [1, 0, 1, 1, 1, 0, 1, 1] : [1, 1, 1, 1, 1, 1, 1, 1];
      for (let k = 0, t = at; t < end - 0.01; k++, t += 0.5)
        if (mask[k % 8]) piano(r, notes[[0, 2, 1, 3, 2, 1, 3, 2][k % 8]!]!, T + t + hum(0.008), Math.min(0.075, 0.045 + (at / 28) * 0.025) + hum(0.008));
    });
    for (const m of [69, 73, 76]) piano(r, m, T + 14.63, 0.06); // the rows landing
    whoosh(r, T + 11.8, 2, -0.6, 0.6);
    for (let t = 16; t < 28; t += 2) {
      kick(r, T + t, 0.2 + (t - 16) * 0.009);
      if (t >= 20) hat(r, T + t + 1, 0.025);
    }
    for (const t of [28, 28.5, 29]) kick(r, T + t, 0.3);
    blip(r, T + 29.41, 900, 0.07, 0.04, 4200); // the click
    kick(r, T + 29.87, 0.34);
    piano(r, 88, T + 30.37, 0.09); // done
    piano(r, 95, T + 30.51, 0.07);
    kick(r, T + 30.87, 0.22);
    whoosh(r, T + 31.8, 1.7, 0.6, -0.2);
    piano(r, 86, T + 34.3, 0.05); // the ring around the button, then its two pulses
    piano(r, 81, T + 34.5, 0.04);
    piano(r, 86, T + 35.1, 0.035);
    piano(r, 86, T + 35.95, 0.03);
    // The chord over the app stops short, a slow swell rises into a beat of silence, and the title lands
    riser(r, T + 37.1, 1.35);
    finale(r, T + 38.5);
  };

  const stop = (sec: number) => {
    if (!run) return;
    const t = ctx.currentTime;
    for (const g of [run.dry, run.wet]) {
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + sec);
    }
    run = null;
  };

  return {
    now: () => ctx.currentTime,
    // Starts the score shortly from now and returns the moment it counts from
    start: () => {
      void ctx.resume();
      stop(0.4);
      run = newRun();
      const T = ctx.currentTime + 0.15;
      score(run, T);
      return T;
    },
    stop,
    mute: (muted: boolean) => master.gain.setTargetAtTime(muted ? 0 : LEVEL, ctx.currentTime, 0.08),
    close: () => setTimeout(() => void ctx.close(), 2000),
  };
};
