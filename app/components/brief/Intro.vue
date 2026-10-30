<script setup lang="ts">
// The daily brief's intro, shown once to each person (see BriefLauncher): a 42-second film over the app, with music,
// made from their own tickets and brief. It can't be skipped; at the end it opens the brief or plays again. Browsers
// only let sound start from a click, so on the web it waits behind a play button; the desktop app starts it at once.
const emit = defineEmits<{ watched: []; open: []; close: [] }>();

const { data, expected, stuck, nameOf } = useDailyBrief();
const { list } = useTickets();
const { me, users, userMap } = useWorkspace();
const { isElectron, platform } = useDesktopPlatform();
const undoKey = platform === "mac" ? "⌘Z" : "Ctrl+Z";

// The film is laid out on a 1710×1038 stage, the size Arty is tuned at, and scaled to the window
const W = 1710;
const H = 1038;
const END = 42;
const SHEET = { x: W / 2 - 440, y: 230, w: 880, h: 640 };
const RING = 2 * Math.PI * 9;

const heading = (n: number) => (n ? `Bugün sizden ${n} şey bekleniyor` : "Bugün sizden bekleyen bir şey kalmadı");
const previewOf = (t: any) =>
  t.last_event?.type === "comment"
    ? `${userMap.value.get(t.last_event.actor_id)?.first_name ?? ""}: ${stripMarkdown(t.last_event.preview ?? "")}`
    : stripMarkdown(t.description ?? "").slice(0, 90);

// For someone whose brief is still empty, the film shows the brief with made-up work instead, never saved anywhere: an
// approval for the cursor to press, a few stuck tickets, a payment day and a deadline. Names are their coworkers'.
const SAMPLE_STUCK = ["Showroom kira artışı", "Kargo anlaşması yenileme", "Ekim ayı prim listesi"];
const SAMPLE_FIELD = [
  "Kargo anlaşması yenileme",
  "Ekim ayı prim listesi",
  "Showroom kira artışı",
  "Yeni sezon numune ödemesi",
  "Depo raf sistemi teklifi",
  "Muhasebe kapanış belgeleri",
  "Personel servis güzergahı",
  "E-fatura entegrasyon hatası",
  "Kumaş tedarikçisi vade talebi",
  "Mağaza açılış bütçesi",
  "Araç sigortası yenilemesi",
  "Fuar katılım onayı",
];
const SAMPLE_NOTES = ["Onayınızı rica ederim.", "Ekteki tabloyu güncelledim.", "Bu hafta içinde dönüş bekliyoruz.", "Fatura sisteme yüklendi."];
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const sampleBrief = (today: string) => {
  const mates = users.value.filter((u) => u.auth_user_id && u.auth_user_id !== me.value?.auth_user_id);
  const mate = (i: number) => mates[i % Math.max(1, mates.length)];
  const item = (n: number, title: string, holder: string | null, since: string | null, days: number, action: string | null) =>
    ({
      ticket_id: `sample-${n}`,
      number: 1040 + n,
      title,
      summary: "",
      action,
      object: null,
      holder: { user_id: holder, outsider: holder ? null : "Tedarikçi" },
      since_id: null,
      since_by: since,
      waiting_since: `${addDays(today, -days)}T09:00:00Z`,
      impact: "internal",
      issue: null,
      status_to: null,
      due: null,
      notify: [],
      issues: [],
      quotes: [],
    }) as unknown as DailyBriefItem;
  const day = (key: string, date: string, items: [string, number | null, string][], payments: boolean) => ({
    key,
    date,
    month: null,
    payments,
    total: payments ? items.reduce((n, [, v]) => n + (v ?? 0), 0) : null,
    items: items.map(([label, value, kind], i) => ({
      ticket_id: `sample-${key}-${i}`,
      number: 1050 + i,
      label,
      amount: value === null ? null : briefMoney(value),
      value,
      kind,
      official: false,
      disputed: false,
    })),
  });
  return {
    exp: [item(1, "Depo için telefon alımı", me.value?.auth_user_id ?? null, mate(0)?.auth_user_id ?? null, 3, "approve")],
    stk: SAMPLE_STUCK.map((t, i) => item(2 + i, t, mate(i + 1)?.auth_user_id ?? null, null, 21 + i * 18, null)),
    cal: [
      day(
        "sample-pay",
        addDays(today, 2),
        [
          ["Kumaş tedarikçisi ödemesi", 48_500, "payment"],
          ["Kargo faturası", 12_300, "payment"],
        ],
        true,
      ),
      day("sample-due", addDays(today, 9), [["Fuar katılım onayı", null, "deadline"]], false),
    ] as BriefCalendarRow[],
    field: SAMPLE_FIELD.map((text, i) => {
      const u = mate(i);
      return { kind: "ticket", path: u?.avatar_path ?? null, name: u ? `${u.first_name} ${u.last_name}`.trim() : "", lead: `#${1100 - i * 7}`, text, sub: SAMPLE_NOTES[i % 4]! };
    }),
  };
};

// What the film shows, taken once when it starts so a refresh underneath can't move it mid-scene
const snapshot = () => {
  const today = data.value?.today ?? localToday();
  const sample = !expected.value.length && !stuck.value.length ? sampleBrief(today) : null;
  const exp = sample?.exp ?? expected.value.slice(0, 3);
  const stk = sample?.stk ?? stuck.value.slice(0, 4);
  const realCal = briefCalendarRows(data.value?.calendar ?? []).slice(0, 3);
  // The row the cursor presses: an approval or a done-button among what's expected, else a reminder
  const e = exp.findIndex((it) => !briefButtons("expected", it, nameOf)[0]!.open);
  const s = stk.findIndex((it) => it.holder.user_id);
  const demo =
    e >= 0
      ? { row: `e${e}`, title: exp[e]!.title, done: briefButtons("expected", exp[e]!, nameOf)[0]!.done, expected: true }
      : s >= 0
        ? { row: `s${s}`, title: stk[s]!.title, done: "Hatırlatıldı", expected: false }
        : null;
  const before = sample ? exp.length : expected.value.length;
  const after = before - (demo?.expected ? 1 : 0);

  // The field of tickets the camera moves through: the person's own list and its latest comments
  const tickets = list.value.slice(0, 26).map((t: any) => ({
    kind: "ticket",
    path: t.created_by_user?.avatar_path ?? null,
    name: `${t.created_by_user?.first_name ?? ""} ${t.created_by_user?.last_name ?? ""}`.trim(),
    lead: `#${t.number}`,
    text: t.title as string,
    sub: previewOf(t),
  }));
  const comments = list.value
    .filter((t: any) => t.last_event?.type === "comment" && t.last_event.preview)
    .slice(0, 10)
    .map((t: any) => {
      const u = userMap.value.get(t.last_event.actor_id);
      return {
        kind: "comment",
        path: u?.avatar_path ?? null,
        name: u ? `${u.first_name} ${u.last_name}`.trim() : "",
        lead: "",
        text: stripMarkdown(t.last_event.preview).slice(0, 70),
        sub: "",
      };
    });
  const field: typeof tickets = [];
  for (let i = 0; i < Math.max(tickets.length, comments.length); i++) field.push(...[tickets[i], comments[i]].filter((x) => !!x));
  if (!field.length) field.push(...(sample?.field ?? sampleBrief(today).field));
  while (field.length && field.length < 36) field.push(...field.slice(0, 36 - field.length));

  return {
    name: me.value?.first_name ?? "",
    today,
    exp,
    stk,
    cal: sample && !realCal.length ? sample.cal : realCal,
    demo,
    before,
    after,
    // The ring after the press counts it among what was done: acted / (acted + still expected)
    share: demo ? 1 / (after + 1) : 0,
    field,
  };
};
const snap = shallowRef<ReturnType<typeof snapshot> | null>(null);

const mid = (size: number) => H / 2 - Math.round(size * 0.6);
const CAPTIONS = [
  { k: "talep", text: "Onlarca talep.", size: 68, top: mid(68) },
  { k: "yorum", text: "Yüzlerce yorum.", size: 68, top: mid(68) },
  { k: "soru", text: "Hangisi sizi bekliyor?", size: 68, top: mid(68) },
  { k: "sayfa", text: "Hepsi tek sayfada." },
  { k: "bekle", text: "Sizden bekleneni.", sub: "Cevabınızı bekleyen talepler, en acili üstte." },
  { k: "takil", text: "Başkasında takılanı.", sub: "Uzun süredir kımıldamayan işler ve kimde oldukları." },
  { k: "kasa", text: "Kasadan çıkacak olanı.", sub: "Taleplerde geçen ödemeler ve tarihler, gün gün." },
  { k: "dokun", text: "Tek dokunuşla.", sub: "Talebi açmadan. İsterseniz birkaç saniye içinde geri alırsınız." },
  { k: "yer", text: "Sağ altta, her sabah hazır.", sub: "Günlük özet butonundan istediğiniz an açabilirsiniz." },
  { k: "baslik", text: "Günlük özet.", size: 116, top: H / 2 - 120, weight: 700, sub: "Her sabah. Yalnızca sizin için." },
].map((c) => ({ size: 50, top: 78, weight: 600, sub: "", ...c }));

const phase = ref<"poster" | "film">(isElectron ? "film" : "poster");
const ready = ref(false);
const ended = ref(false);
const muted = ref(false);
const leaving = ref(false);
// A new key on replay gives the film fresh elements, measured again from scratch
const take = ref(0);

const root = ref<HTMLElement>();
const frame = ref<HTMLElement>();
const q = (k: string) => root.value?.querySelector<HTMLElement>(`[data-k="${k}"]`) ?? null;
const fit = ref(1);
const layout = () => (fit.value = Math.min(innerWidth / W, innerHeight / H));
// An element's box on the stage, from where it is drawn now
const rel = (el: Element) => {
  const f = frame.value!.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: (r.left - f.left) / fit.value, y: (r.top - f.top) / fit.value, w: r.width / fit.value, h: r.height / fit.value };
};

const tl = createFilmTimeline();

// Every scene's keyframes, measured from the film's elements before any of them moves
const build = () => {
  const s = snap.value!;
  tl.clear();
  const sc = q("sc")!;
  const maxScroll = Math.max(0, sc.offsetHeight - SHEET.h);
  const scrollTo = (el: HTMLElement | null) => (el ? -Math.min(Math.max(0, el.offsetTop - 84), maxScroll) : 0);
  const reveal = (k: string, tin: number, tout: number | null, size = 50) => {
    q(k)
      ?.querySelectorAll<HTMLElement>("[data-word]")
      .forEach((w, i) =>
        tl.track(w, [
          [tin + i * 0.09, { y: size * 1.3, o: 0 }],
          [tin + i * 0.09 + 1.2, { y: 0, o: 1 }, "expo"],
        ]),
      );
    tl.track(q(`${k}-sub`), [
      [tin + 0.6, { o: 0, y: 10 }],
      [tin + 1.8, { o: 1, y: 0 }, "out"],
    ]);
    if (tout)
      tl.track(q(k), [
        [tin + 1.2, { y: 0 }],
        [tout - 0.9, { y: -6 }, "lin"],
        [tout, { o: 0, y: -20, b: 8 }],
      ]);
  };

  // 0–4.7  08:59 turns to 09:00, a good morning
  tl.track(q("clock"), [
    [0.33, { o: 0, b: 16, s: 1.06 }],
    [2.13, { o: 1, b: 0, s: 1 }, "out"],
    [3.93, { s: 0.985 }, "lin"],
    [4.73, { o: 0, b: 12, y: -18, s: 0.97 }],
  ]);
  ["d3", "d2", "d1"].forEach((k, i) =>
    tl.track(q(k), [
      [1.93 + i * 0.1, { y: 0 }],
      [2.53 + i * 0.1, { y: -192 }],
    ]),
  );
  tl.track(q("greet"), [
    [2.6, { o: 0, y: 14, b: 6 }],
    [3.87, { o: 1, y: 0, b: 0 }, "out"],
  ]);

  // 4.4–13  The camera moves through the person's tickets and comments, sharp only near its focus
  let seed = 23;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const cards = [...frame.value!.querySelectorAll<HTMLElement>("[data-field]")].map((el, i, all) => {
    const a = rnd() * Math.PI * 2;
    const r = 330 + rnd() * 640;
    return { el, x: Math.cos(a) * r * 1.3, y: Math.sin(a) * r * 0.72, z: -300 - (i / all.length) * 4300 - rnd() * 200, k: 0.75 + rnd() * 0.25 };
  });
  const io = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const dolly = (t: number) => 2350 * io(clamp01((t - 4.4) / 8.53)) + 2200 * clamp01((t - 11.87) / 1.2) ** 2;
  tl.effect((t) => {
    const D = dolly(t);
    const g = clamp01((t - 4.4) / 1.33) * (1 - 0.55 * clamp01((t - 10.67) / 1.07)) * (1 - clamp01((t - 12) / 0.8));
    for (const c of cards) {
      const z = c.z + D;
      const o = g * c.k * clamp01((900 - z) / 380) * clamp01((z + 4400) / 1400);
      if (o < 0.004) {
        setFilmStyle(c.el, "visibility", "hidden");
        continue;
      }
      // Blur in half-pixel steps, so it is redrawn only when the depth really changes
      const b = Math.round(Math.min(10, Math.abs(z + 520) / 230) * 2) / 2;
      setFilmStyle(c.el, "visibility", "");
      setFilmStyle(c.el, "opacity", o.toFixed(2));
      setFilmStyle(c.el, "zIndex", String(Math.round(z + 6000)));
      setFilmStyle(c.el, "transform", `translate3d(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px,${z.toFixed(1)}px)`);
      setFilmStyle(c.el, "filter", b >= 0.5 ? `blur(${b}px)` : "");
    }
  });
  tl.track(q("vig"), [
    [5.2, { o: 0 }],
    [6, { o: 1 }],
    [12.27, {}],
    [12.93, { o: 0 }],
  ]);
  reveal("talep", 5.6, 7.93, 68);
  reveal("yorum", 8.07, 10.33, 68);
  reveal("soru", 10.47, 12.73, 68);

  // 10.5–14.7  What waits on the person comes forward and flies into its place on the page
  const rows = [...s.exp.map((_, i) => q(`row-e${i}`)), ...s.stk.map((_, i) => q(`row-s${i}`))].filter((r): r is HTMLElement => !!r);
  const START = [
    [-560, -250],
    [520, -190],
    [-470, 250],
    [560, 270],
  ] as const;
  rows
    .filter((r) => {
      const R = rel(r);
      return R.y + R.h <= SHEET.y + SHEET.h - 24;
    })
    .slice(0, 4)
    .forEach((row, i) => {
      const R = rel(row);
      const [title, sub] = [...(row.querySelector("[aria-expanded]")?.children ?? [])].map((e) => e.textContent ?? "");
      const fly = document.createElement("div");
      fly.setAttribute("aria-hidden", "true");
      Object.assign(fly.style, { position: "absolute", left: "50%", top: "50%", width: `${R.w}px`, height: `${R.h}px`, margin: `${-R.h / 2}px 0 0 ${-R.w / 2}px`, opacity: "0" });
      const dark = document.createElement("div");
      Object.assign(dark.style, {
        position: "absolute",
        inset: "0",
        display: "flex",
        alignItems: "center",
        paddingLeft: "1.25rem",
        borderRadius: "18px",
        background: "#1c1c1e",
        boxShadow: "inset 0 0 0 .5px rgb(255 255 255 / .14)",
      });
      // The row's own title and subline, light on dark, until the row itself fades in over it
      const text = document.createElement("div");
      for (const [n, line] of [title, sub].entries()) {
        const el = Object.assign(document.createElement("div"), { textContent: line ?? "" });
        Object.assign(el.style, n ? { fontSize: ".9375rem", color: "rgb(255 255 255 / .5)" } : { fontSize: "1.0625rem", fontWeight: "600", color: "#fff" });
        text.append(el);
      }
      dark.append(text);
      const light = document.createElement("div");
      Object.assign(light.style, { position: "absolute", inset: "0", borderRadius: "18px", background: "#fff", overflow: "hidden" });
      light.innerHTML = row.outerHTML.replace(/ (id|data-k)="[^"]*"/g, "");
      fly.append(dark, light);
      q("flyers")!.append(fly);
      const [x0, y0] = START[i]!;
      const d = i * 0.09;
      tl.track(fly, [
        [10.53 + d, { x: x0 * 1.3, y: y0 * 1.3, z: -2800, b: 8 }],
        [11.87 + d, { x: x0, y: y0, z: -1100, b: 2 }, "out"],
        [12.47 + d, { x: x0 * 0.96, y: y0 * 0.96, z: -1000 }, "lin"],
        [14.2 + d * 0.5, { x: R.x + R.w / 2 - W / 2, y: R.y + R.h / 2 - H / 2, z: 0, b: 0 }],
      ]);
      tl.track(fly, [
        [10.53 + d, { o: 0 }],
        [11.87 + d, { o: 1 }, "out"],
        [14.6, {}],
        [14.73, { o: 0 }],
      ]);
      tl.track(light, [
        [13.47 + d, { o: 0 }],
        [14.13 + d, { o: 1 }],
      ]);
      // Empty until its row lands
      tl.track(row, [
        [14.6, { o: 0 }],
        [14.67, { o: 1 }],
      ]);
    });

  // 12.7–32  The page: it settles, then each group in turn
  tl.track(q("sheetCam"), [
    [12.67, { s: 0.9, rx: 20, y: 70 }],
    [14.4, { s: 1, rx: 0, y: 0 }, "out"],
  ]);
  tl.track(q("sheetCam"), [
    [12.67, { o: 0, b: 8 }],
    [14.4, { o: 1, b: 0 }, "out"],
  ]);
  reveal("sayfa", 13, 15.67);
  const off = { o: 0.22, b: 1.6 };
  const on = { o: 1, b: 0 };
  for (const [k, f] of [
    ["sh", [on, off, off]],
    ["sx", [on, off, off]],
    ["ss", [off, on, off]],
    ["sk", [off, off, on]],
  ] as const)
    tl.track(q(k), [
      [15.87, on],
      [16.8, f[0]],
      [19.4, {}],
      [20.33, f[1]],
      [23.4, {}],
      [24.33, f[2]],
      [27.4, {}],
      [28.33, on],
    ]);
  reveal("bekle", 16.13, 19.47);
  reveal("takil", 20.13, 23.47);
  reveal("kasa", 24.13, 27.47);

  // 28–32  The camera closes in on one row and the cursor presses its button
  const Z = 1.2;
  const row = s.demo ? q(`row-${s.demo.row}`) : (rows[0] ?? null);
  const R = row ? rel(row) : { x: SHEET.x, y: SHEET.y + 200, w: SHEET.w, h: 64 };
  const rowY = R.y - SHEET.y;
  const scY = -Math.min(Math.max(0, rowY - 260), maxScroll);
  const oy = rowY + scY + R.h / 2;
  q("sheetBox")!.style.transformOrigin = `50% ${oy}px`;
  tl.track(sc, [
    [19.4, { y: 0 }],
    [20.47, { y: scrollTo(q("ss")) }],
    [23.4, {}],
    [24.47, { y: scrollTo(q("sk")) }],
    [27.4, {}],
    [28.4, { y: scY }],
  ]);
  tl.track(q("sheetBox"), [
    [16, { s: 1 }],
    [28, { s: 1.03 }, "lin"],
    [29.07, { s: Z }],
    [31, {}],
    [32.4, { s: 1 }],
  ]);
  reveal("dokun", 28.13, 31.8);
  // The page grows towards the caption as the camera closes in, so the caption makes room for it
  const zoomTop = SHEET.y + oy * (1 - Z);
  const lift = Math.min(72, Math.max(0, 78 + 60 + 12 + 30 + 32 - zoomTop));
  tl.track(q("dokun-lift"), [
    [28.4, { y: 0 }],
    [29.07, { y: -lift }],
  ]);
  const btn = s.demo && row ? row.querySelector<HTMLElement>(s.demo.expected ? ".brief-glass-tint" : ".brief-glass-soft") : null;
  if (s.demo && btn) {
    const B = rel(btn);
    const O = { x: SHEET.x + SHEET.w / 2, y: SHEET.y + oy };
    const bx = O.x + (B.x + B.w / 2 - O.x) * Z + 4;
    const by = O.y + (B.y + scY + B.h / 2 - O.y) * Z + 6;
    btn.style.transition = "none";
    tl.track(q("cursor"), [
      [28.33, { o: 0, x: bx + 300, y: by + 230 }],
      [28.67, { o: 1 }],
      [29.31, { x: bx, y: by }],
      [29.37, { s: 1 }],
      [29.45, { s: 0.84 }, "out"],
      [29.6, { s: 1 }],
      [30.53, {}],
      [31.07, { o: 0, x: bx + 40, y: by + 60 }],
    ]);
    tl.track(btn, [
      [29.37, { s: 1 }],
      [29.47, { s: 0.9 }, "out"],
      [29.73, { s: 1 }],
    ]);
    tl.track(q("done-row"), [
      [29.73, { o: 0, b: 4 }],
      [30.33, { o: 1, b: 0 }],
    ]);
    tl.track(q("done-icon"), [
      [29.73, { s: 0.5 }],
      [30.47, { s: 1 }, "out"],
    ]);
    if (s.demo.expected) {
      tl.track(q("h1a"), [
        [29.73, { o: 1 }],
        [30.2, { o: 0 }],
      ]);
      tl.track(q("h1b"), [
        [29.87, { o: 0 }],
        [30.4, { o: 1 }],
      ]);
    }
    tl.track(q("n0"), [
      [29.73, { o: 1 }],
      [30, { o: 0 }],
    ]);
    tl.track(q("n1"), [
      [29.87, { o: 0 }],
      [30.13, { o: 1 }],
    ]);
    tl.track(
      q("ring"),
      [
        [29.6, { v: 0 }],
        [30.47, { v: s.share }, "out"],
      ],
      (el, p) => {
        el.setAttribute("stroke-dashoffset", String(RING * (1 - p.v)));
        el.setAttribute("stroke", p.v > 0.98 ? "var(--brief-green)" : "var(--brief-blue)");
      },
    );
    tl.track(q("toast"), [
      [30, { o: 0, y: 16 }],
      [30.6, { o: 1, y: 0 }, "out"],
    ]);
  }

  // 32–37.4  Back to the app, as the person left it (copied now, while the screen is still dark), then in on its button
  stageApp();
  reveal("yer", 32.6, 36.6);

  // 38.5–42  After a breath of black, the title on the low hit, settling slowly towards the viewer
  reveal("baslik", 38.5, null, 116);
  tl.track(q("baslik"), [
    [38.5, { s: 1 }],
    [42.5, { s: 1.04 }, "lin"],
  ]);
  tl.track(q("end"), [
    [40.5, { o: 0, y: 12 }],
    [41.3, { o: 1, y: 0 }, "out"],
  ]);
  tl.track(q("progress"), [
    [41.4, { o: 1 }],
    [42, { o: 0 }],
  ]);
  const progress = q("progress")!;
  tl.effect((t) => setFilmStyle(progress, "transform", `scaleX(${clamp01(t / END).toFixed(4)})`));
};

// The camera pulls back from the page to the whole app and the page shrinks into its button at the bottom right;
// then it moves in on the button while the rest of the app dims, and a ring round the button pulses twice
const stageApp = () => {
  const app = document.getElementById("__nuxt");
  const mini = q("mini");
  if (!app || !mini) return;
  const copy = app.cloneNode(true) as HTMLElement;
  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
  copy.setAttribute("inert", "");
  mini.replaceChildren(copy);
  const M = (0.62 * W) / innerWidth;
  const MY = 40;
  const origin = { x: W / 2 - innerWidth / 2, y: H / 2 - innerHeight / 2 };
  Object.assign(mini.style, { width: `${innerWidth}px`, height: `${innerHeight}px`, left: `${origin.x}px`, top: `${origin.y}px`, borderRadius: `${34 / M}px` });

  const button = copy.querySelector('[aria-label^="Günlük özeti aç"]');
  const C = { x: W / 2, y: H / 2 };
  if (!button) {
    tl.track(mini, [
      [31.87, { o: 0, s: M * 1.3, y: MY, b: 6 }],
      [33.47, { o: 1, s: M, y: MY, b: 0 }, "out"],
      [36.6, { s: M * 1.04 }, "lin"],
      [37.4, { o: 0, b: 10 }],
    ]);
    tl.track(q("sheetMove"), [
      [32, { o: 1, s: 1 }],
      [33.07, { o: 0, s: 0.9 }],
    ]);
    return;
  }
  const L = rel(button);
  const d = { x: L.x + L.w / 2 - C.x, y: L.y + L.h / 2 - C.y };
  // In close on the corner the button lives in: the app larger than life, its bottom-right corner just inside the
  // frame's, so the button sits big near the corner with the edge of the app round it
  const corner = (k: number) => {
    const sc = (k * W) / innerWidth;
    return { s: sc, x: W - 70 - C.x - (sc * innerWidth) / 2, y: H - 60 - C.y - (sc * innerHeight) / 2 };
  };
  tl.track(mini, [
    [31.87, { o: 0, s: M * 1.3, x: 0, y: MY, b: 6 }],
    [33.47, { o: 1, s: M, y: MY, b: 0 }, "out"],
    [35.3, corner(1.16)],
    [36.6, corner(1.19), "lin"],
    [37.4, { o: 0, b: 10 }],
  ]);

  const Lc = { x: C.x + d.x * M, y: C.y + MY + d.y * M };
  tl.track(q("sheetMove"), [
    [31.87, { x: 0, y: 0, s: 1 }],
    [33.33, { x: Lc.x - C.x, y: Lc.y - (SHEET.y + SHEET.h / 2), s: (L.w * M) / SHEET.w }],
  ]);
  tl.track(q("sheetMove"), [
    [32.67, { o: 1 }],
    [33.27, { o: 0 }],
  ]);

  // Inside the app's copy, so they move with the camera: the dimming, a ring round the button and its pulses
  const b = { x: L.x - origin.x, y: L.y - origin.y, w: L.w, h: L.h };
  const layer = (css: Partial<CSSStyleDeclaration>) => {
    const el = document.createElement("div");
    Object.assign(el.style, { position: "absolute", pointerEvents: "none", opacity: "0", ...css });
    mini.append(el);
    return el;
  };
  const glow = b.w * 0.75;
  const dim = layer({
    inset: "0",
    background: `radial-gradient(ellipse ${glow}px ${glow * 0.7}px at ${b.x + b.w / 2}px ${b.y + b.h / 2}px, transparent 30%, rgb(0 0 0 / 0.62) 100%)`,
  });
  const around = (pad: number, border: number) =>
    layer({
      left: `${b.x - pad}px`,
      top: `${b.y - pad}px`,
      width: `${b.w + pad * 2}px`,
      height: `${b.h + pad * 2}px`,
      borderRadius: "999px",
      border: `${border}px solid #0a84ff`,
    });
  const ring = around(10, 4);
  ring.style.boxShadow = "0 0 28px rgb(10 132 255 / 0.55), inset 0 0 12px rgb(10 132 255 / 0.25)";
  tl.track(dim, [
    [33.8, { o: 0 }],
    [34.8, { o: 1 }, "out"],
  ]);
  tl.track(ring, [
    [34.2, { o: 0, s: 1.5 }],
    [34.9, { o: 1, s: 1 }, "out"],
  ]);
  for (const at of [35.1, 35.95]) {
    const pulse = around(10, 3);
    tl.track(pulse, [
      [at, { o: 0.9, s: 1 }],
      [at + 1, { o: 0, s: 1.55 }, "out"],
    ]);
  }
};

// ── Playing ──────────────────────────────────────────────────────────
let music: ReturnType<typeof createBriefMusic> | null = null;
let T0 = 0;
let raf = 0;
let sentWatched = false;
const now = () => performance.now() / 1000;

const play = async () => {
  snap.value = snapshot();
  phase.value = "film";
  ready.value = false;
  ended.value = false;
  take.value++;
  await nextTick();
  layout();
  build();
  try {
    music ??= createBriefMusic();
    music.start();
  } catch {}
  T0 = now() + 0.15;
  tl.draw(0);
  ready.value = true;
};

const tick = () => {
  if (ready.value) {
    const t = now() - T0;
    tl.draw(t);
    if (grain.value) grain.value.style.backgroundPosition = `${Math.random() * 220}px ${Math.random() * 220}px`;
    if (t >= END && !ended.value) {
      ended.value = true;
      if (!sentWatched) emit("watched");
      sentWatched = true;
    }
  }
  raf = requestAnimationFrame(tick);
};

// The brief has loaded (an empty one plays with sample work): the invitation appears, or in the desktop app the film starts
const briefReady = computed(() => !!data.value);
watch(
  briefReady,
  (v) => {
    if (v && isElectron && !snap.value) setTimeout(() => void play(), 400);
  },
  { immediate: true },
);

const toggleMute = () => {
  muted.value = !muted.value;
  music?.mute(muted.value);
};
const open = () => {
  leaving.value = true;
  music?.stop(1.6);
  emit("open");
  setTimeout(() => emit("close"), 1000);
};
const onKey = (e: KeyboardEvent) => {
  e.stopPropagation();
  if (e.key === "Escape" && ended.value) open();
};

// Film grain, made once and shifted every frame
const grain = ref<HTMLElement>();
const grainUrl = ref("");
// The app underneath can't be clicked, focused or typed into while the film is up
let app: HTMLElement | null = null;
onMounted(() => {
  app = document.getElementById("__nuxt");
  app?.setAttribute("inert", "");
  (document.activeElement as HTMLElement | null)?.blur();
  const c = document.createElement("canvas");
  c.width = c.height = 220;
  const g = c.getContext("2d")!;
  const img = g.createImageData(220, 220);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.random() * 255;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grainUrl.value = c.toDataURL();
  layout();
  addEventListener("resize", layout);
  addEventListener("keydown", onKey, true);
  raf = requestAnimationFrame(tick);
});
onBeforeUnmount(() => {
  app?.removeAttribute("inert");
  cancelAnimationFrame(raf);
  removeEventListener("resize", layout);
  removeEventListener("keydown", onKey, true);
  music?.close();
});
</script>

<template>
  <Teleport to="body">
    <div
      ref="root"
      class="brief fixed inset-0 z-[100] overflow-hidden transition-[background-color,opacity] duration-1000"
      :class="[snap ? 'bg-black' : 'bg-transparent', leaving && 'pointer-events-none opacity-0']"
      role="dialog"
      aria-modal="true"
      aria-label="Günlük özet tanıtımı">
      <!-- The app dims and blurs away slowly, then the invitation rises into place -->
      <Transition
        appear
        enter-active-class="transition-opacity duration-1000 ease-out"
        enter-from-class="opacity-0"
        leave-active-class="transition-opacity duration-700"
        leave-to-class="opacity-0">
        <div v-if="phase === 'poster'" class="absolute inset-0 bg-black/80 backdrop-blur-2xl">
          <Transition appear enter-active-class="transition duration-1000 delay-500 ease-[cubic-bezier(0.32,0.72,0,1)]" enter-from-class="translate-y-4 opacity-0">
            <div v-if="briefReady" class="flex h-full flex-col items-center justify-center">
              <div class="text-[1.75rem] font-semibold tracking-[-0.01em] text-white">Arty'de yeni bir şey var</div>
              <div class="mt-2 text-[1.0625rem] text-white/55">Kısa bir tanıtım. Sesi açık izleyin.</div>
              <button
                type="button"
                aria-label="İzle"
                class="brief-press mt-12 flex size-[5.5rem] cursor-pointer items-center justify-center rounded-full bg-white text-black"
                @click="play">
                <svg viewBox="0 0 24 24" class="size-9 translate-x-0.5" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
              </button>
            </div>
          </Transition>
        </div>
      </Transition>

      <div
        v-if="snap"
        :key="take"
        ref="frame"
        class="absolute top-1/2 left-1/2 h-[1038px] w-[1710px] origin-top-left text-white"
        :class="ready ? '' : 'invisible'"
        :style="{ transform: `scale(${fit}) translate(-50%, -50%)` }">
        <!-- 08:59 → 09:00 -->
        <div data-k="clock" class="absolute inset-x-0 text-center" :style="{ top: `${H / 2 - 130}px` }">
          <div class="text-[176px] leading-[192px] font-extralight tracking-[-0.02em]">
            0<span class="inline-block h-[192px] overflow-hidden align-top"
              ><span data-k="d1" class="inline-block">8<br />9</span></span
            >:<span class="inline-block h-[192px] overflow-hidden align-top"
              ><span data-k="d2" class="inline-block">5<br />0</span></span
            ><span class="inline-block h-[192px] overflow-hidden align-top"
              ><span data-k="d3" class="inline-block">9<br />0</span></span
            >
          </div>
          <div data-k="greet" class="mt-4 text-[34px] leading-[42px] font-medium tracking-[-0.015em] text-white/70">Günaydın{{ snap.name ? `, ${snap.name}` : "" }}.</div>
        </div>

        <!-- The app, copied in when the camera pulls back to it -->
        <div data-k="mini" class="absolute overflow-hidden bg-[#f7f5f3] shadow-[0_80px_160px_-40px_rgb(0_0_0/0.9)] [contain:layout_paint]" style="opacity: 0" />

        <!-- The brief, drawn with its own rows -->
        <div data-k="sheetMove" class="absolute top-[230px] left-1/2 -ml-[440px] h-[640px] w-[880px] [perspective:1600px]">
          <div data-k="sheetCam" class="absolute inset-0" style="opacity: 0">
            <div
              data-k="sheetBox"
              class="pointer-events-none relative h-full w-full overflow-hidden rounded-[34px] bg-(--brief-bg) text-(--brief-label) shadow-[0_60px_120px_-30px_rgb(0_0_0/0.85)]">
              <div class="absolute inset-x-0 top-0 z-20 flex h-[4.25rem] items-center px-5">
                <div class="flex-1">
                  <span v-if="snap.before || snap.demo" class="brief-glass inline-flex h-11 items-center gap-2 rounded-full px-3 text-[0.9375rem] font-semibold">
                    <svg viewBox="0 0 24 24" class="size-[1.375rem] -rotate-90">
                      <circle cx="12" cy="12" r="9" fill="none" stroke="var(--brief-fill)" stroke-width="3.5" />
                      <circle
                        data-k="ring"
                        cx="12"
                        cy="12"
                        r="9"
                        fill="none"
                        stroke="var(--brief-blue)"
                        stroke-width="3.5"
                        stroke-linecap="round"
                        :stroke-dasharray="RING"
                        :stroke-dashoffset="RING" />
                    </svg>
                    <span class="grid">
                      <span data-k="n0" class="[grid-area:1/1]">0/{{ snap.before }}</span>
                      <span data-k="n1" class="opacity-0 [grid-area:1/1]">1/{{ snap.after + 1 }}</span>
                    </span>
                  </span>
                </div>
                <span class="brief-glass flex size-11 items-center justify-center rounded-full"><UiSystemIcon name="xmark" weight="medium" class="size-4" /></span>
              </div>
              <div class="absolute inset-x-0 top-0 z-10 h-24 bg-linear-to-b from-(--brief-bg) from-20% to-transparent" />

              <div data-k="sc" class="px-10 pt-[5.25rem] pb-10">
                <div data-k="sh" class="px-5">
                  <div class="text-[0.9375rem] font-semibold text-(--brief-red)">{{ briefHeaderDate(snap.today) }}</div>
                  <h1 class="mt-0.5 grid text-[2.125rem] leading-[2.5625rem] font-bold">
                    <span data-k="h1a" class="[grid-area:1/1]">{{ heading(snap.before) }}</span>
                    <span data-k="h1b" class="opacity-0 [grid-area:1/1]">{{ heading(snap.after) }}</span>
                  </h1>
                </div>

                <section data-k="sx" class="mt-10">
                  <h2 class="px-5 pb-2 text-[1.0625rem] font-semibold">Sizden bekleniyor</h2>
                  <div class="overflow-hidden rounded-[1.625rem] bg-white">
                    <div v-for="(item, i) in snap.exp" :key="item.ticket_id" :data-k="`row-e${i}`" class="relative">
                      <BriefItem :item="item" section="expected" :divider="i > 0" />
                      <div v-if="snap.demo?.row === `e${i}`" data-k="done-row" class="absolute inset-0 flex items-center gap-3 bg-white pr-4 pl-5 opacity-0">
                        <UiSystemIcon data-k="done-icon" name="checkmark.circle.fill" weight="medium" class="size-7 shrink-0 text-(--brief-green)" />
                        <div class="min-w-0">
                          <div class="truncate text-[1.0625rem] font-semibold">{{ snap.demo.title }}</div>
                          <div class="text-[0.9375rem] text-(--brief-secondary)">{{ snap.demo.done }}</div>
                        </div>
                      </div>
                    </div>
                    <div v-if="!snap.exp.length" class="flex min-h-16 items-center gap-3 py-3.5 pr-4 pl-5">
                      <UiSystemIcon name="checkmark.circle.fill" weight="medium" class="size-7 text-(--brief-green)" />
                      <div>
                        <div class="text-[1.0625rem] font-semibold">Hepsi tamam</div>
                        <div class="text-[0.9375rem] text-(--brief-secondary)">Yeni bir iş gelince burada görünür.</div>
                      </div>
                    </div>
                  </div>
                </section>

                <section data-k="ss" class="mt-10">
                  <h2 class="px-5 pb-2 text-[1.0625rem] font-semibold">Takılan işler</h2>
                  <div class="overflow-hidden rounded-[1.625rem] bg-white">
                    <div v-for="(item, i) in snap.stk" :key="item.ticket_id" :data-k="`row-s${i}`" class="relative">
                      <BriefItem :item="item" section="stuck" :divider="i > 0" />
                      <div v-if="snap.demo?.row === `s${i}`" data-k="done-row" class="absolute inset-0 flex items-center gap-3 bg-white pr-4 pl-5 opacity-0">
                        <UiSystemIcon data-k="done-icon" name="checkmark.circle.fill" weight="medium" class="size-7 shrink-0 text-(--brief-green)" />
                        <div class="min-w-0">
                          <div class="truncate text-[1.0625rem] font-semibold">{{ snap.demo.title }}</div>
                          <div class="text-[0.9375rem] text-(--brief-secondary)">{{ snap.demo.done }}</div>
                        </div>
                      </div>
                    </div>
                    <div v-if="!snap.stk.length" class="flex min-h-16 items-center py-3.5 pr-4 pl-5 text-[1.0625rem] text-(--brief-secondary)">Şu an takılan bir iş yok.</div>
                  </div>
                </section>

                <section data-k="sk" class="mt-10">
                  <h2 class="px-5 pb-2 text-[1.0625rem] font-semibold">Takvim</h2>
                  <div class="overflow-hidden rounded-[1.625rem] bg-white">
                    <BriefDay v-for="(row, i) in snap.cal" :key="row.key" :row="row" :today="snap.today" :divider="i > 0" />
                    <div v-if="!snap.cal.length" class="flex min-h-16 items-center py-3.5 pr-4 pl-5 text-[1.0625rem] text-(--brief-secondary)">
                      Yaklaşan bir ödeme ya da tarih yok.
                    </div>
                  </div>
                </section>
              </div>

              <div class="absolute inset-x-0 bottom-0 z-10 h-20 bg-linear-to-t from-(--brief-bg) to-transparent" />
              <div
                v-if="snap.demo"
                data-k="toast"
                class="brief-glass absolute bottom-6 left-1/2 z-20 -ml-[9.5rem] flex w-[19rem] items-center gap-3 rounded-full py-1.5 pr-1.5 pl-4 text-[0.9375rem]"
                style="opacity: 0">
                <UiSystemIcon name="checkmark.circle.fill" weight="medium" class="size-4 text-(--brief-green)" />
                {{ snap.demo.done }}
                <span class="ml-auto flex h-9 items-center rounded-full px-3.5 font-semibold text-(--brief-blue)"
                  >Geri al <span class="ml-1 font-normal opacity-60">{{ undoKey }}</span></span
                >
              </div>
            </div>
          </div>
        </div>

        <!-- The person's tickets and comments, in depth -->
        <div class="absolute inset-0 [perspective:1100px]">
          <div
            v-for="(c, i) in snap.field"
            :key="i"
            data-field
            class="absolute top-1/2 left-1/2 flex gap-3 will-change-transform"
            :class="
              c.kind === 'ticket'
                ? '-mt-[39px] -ml-[220px] h-[78px] w-[440px] items-center rounded-[18px] bg-[#1c1c1e] px-4 shadow-[inset_0_0_0_0.5px_rgb(255_255_255/0.1)]'
                : '-mt-[30px] -ml-[200px] w-[400px] items-end'
            "
            style="visibility: hidden">
            <UiAvatar :path="c.path" :name="c.name" :size="c.kind === 'ticket' ? 'lg' : 'sm'" />
            <div v-if="c.kind === 'ticket'" class="min-w-0 flex-1">
              <div class="truncate text-[15px] font-medium text-white/85">
                <span class="text-white/40">{{ c.lead }}</span> {{ c.text }}
              </div>
              <div class="mt-0.5 truncate text-[13px] text-white/40">{{ c.sub }}</div>
            </div>
            <div v-else class="min-w-0 rounded-[20px] bg-[#2c2c2e] px-4 py-2.5">
              <div class="text-[12px] text-white/45">{{ c.name }}</div>
              <div class="truncate text-[15px] text-white/85">{{ c.text }}</div>
            </div>
          </div>
        </div>
        <div data-k="flyers" class="absolute inset-0 [perspective:1100px]" />
        <div data-k="vig" class="absolute inset-0 bg-[radial-gradient(ellipse_34%_22%_at_50%_50%,rgb(0_0_0/0.9),transparent)]" style="opacity: 0" />
        <svg data-k="cursor" width="30" height="44" viewBox="0 0 15 22" class="absolute top-0 left-0 z-[9500] origin-[3px_2px]" style="opacity: 0" aria-hidden="true">
          <path d="M1 1v16.2l4-3.9 2.6 6.1 2.6-1.1-2.5-6h5.6z" fill="#000" stroke="#fff" stroke-width="1.1" stroke-linejoin="round" />
        </svg>

        <!-- Words rise from under a line, one after another -->
        <div v-for="c in CAPTIONS" :key="c.k" :data-k="`${c.k}-lift`" class="absolute inset-x-0" :style="{ top: `${c.top}px` }">
          <div :data-k="c.k" class="text-center tracking-[-0.024em]">
            <div :style="{ fontSize: `${c.size}px`, lineHeight: `${Math.round(c.size * 1.2)}px`, fontWeight: c.weight }">
              <template v-for="(w, i) in c.text.split(' ')" :key="i"
                ><span class="-mb-[0.17em] inline-block overflow-hidden px-[0.03em] pb-[0.17em] align-top"
                  ><span data-word class="inline-block" style="opacity: 0">{{ w }}</span></span
                >{{ " " }}</template
              >
            </div>
            <div v-if="c.sub" :data-k="`${c.k}-sub`" class="mt-3 text-[22px] leading-[30px] tracking-[-0.01em] text-white/55" style="opacity: 0">{{ c.sub }}</div>
          </div>
        </div>
        <div data-k="end" class="absolute inset-x-0 flex items-center justify-center gap-3" :style="{ top: `${H / 2 + 92}px`, opacity: 0 }">
          <button type="button" class="brief-press h-[54px] cursor-pointer rounded-full bg-white px-8 text-[17px] font-semibold text-black" @click="open">Özetimi aç</button>
          <button type="button" class="brief-press flex h-[54px] cursor-pointer items-center gap-2 rounded-full px-5 text-[17px] text-white/70 hover:text-white" @click="play">
            <svg viewBox="0 0 24 24" class="size-[18px]" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v3.7h3.7" />
            </svg>
            Tekrar izle
          </button>
        </div>
        <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_70%_at_50%_50%,transparent_55%,rgb(0_0_0/0.45))]" />
      </div>

      <template v-if="phase === 'film'">
        <div ref="grain" class="pointer-events-none absolute -inset-1/2 opacity-5 mix-blend-screen" :style="{ backgroundImage: `url(${grainUrl})` }" />
        <div data-k="progress" class="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-white/30" />
        <button
          type="button"
          :aria-label="muted ? 'Sesi aç' : 'Sesi kapat'"
          class="brief-press absolute top-6 right-6 flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/85 shadow-[inset_0_0_0_0.5px_rgb(255_255_255/0.14)] backdrop-blur-xl"
          @click="toggleMute">
          <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
            <path v-if="muted" d="m16 9.5 5 5m0-5-5 5" />
            <path v-else d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
          </svg>
        </button>
      </template>
    </div>
  </Teleport>
</template>
