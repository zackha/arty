<script setup lang="ts">
// A landscape in 1-bit pixels: mountains are the top half of the logo's diamond (exactly 45°), the sun is the logo, and its light
// falls on the slopes facing it. Ordered dithering gives the tones; each range fades into mist at its foot.
const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];
const threshold = (i: number, j: number) => (BAYER[j % 8]![i % 8]! + 0.5) / 64;

// A cell holds its ink, numbered from 1 into INK_COLORS; 0 is empty sky
const INK = { halo: 1, far: 2, mid: 3, near: 4, ground: 5 };
const INK_COLORS = ["#b6d6f2", "#c3ccd2", "#7d8e9a", "#3a4b58", "#05141d"];
// Peaks are [x, height] as parts of the field; the first peak of a snowy range wears the snow
const RANGES = [
  {
    ink: INK.far,
    tone: 0.4,
    fade: 0.95,
    snow: 0,
    peaks: [
      [0.1, 0.5],
      [0.52, 0.5],
      [0.95, 0.48],
    ],
  },
  {
    ink: INK.mid,
    tone: 0.62,
    fade: 0.9,
    snow: 0.12,
    peaks: [
      [0.34, 0.86],
      [0.14, 0.4],
    ],
  },
  {
    ink: INK.near,
    tone: 0.82,
    fade: 0.85,
    snow: 0,
    peaks: [
      [0.04, 0.34],
      [0.57, 0.28],
      [0.89, 0.3],
    ],
  },
];

const canvas = ref<HTMLCanvasElement>();

const paint = (element: HTMLCanvasElement) => {
  const [width, height] = [element.clientWidth, element.clientHeight];
  const narrow = width < 700;
  const cell = narrow ? 3 : 4;
  const tile = narrow ? 7 : 9;
  const cols = Math.ceil(width / cell);
  const rows = Math.floor(height / cell);
  const top = height - rows * cell;
  const sunX = Math.round(cols * 0.71);
  const sunY = Math.round(rows * 0.42);
  const grid = new Uint8Array(cols * rows);

  // Sky: rings of the diamond around the logo, thinning outwards and gone before the top edge
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const ring = Math.floor((Math.abs(i - sunX) + Math.abs(j - sunY) - 3.5 * tile) / tile);
      if (ring >= 0 && ring < 3 && (0.2 - ring * 0.06) * Math.min(1, j / (tile * 1.5)) > threshold(i, j)) grid[j * cols + i] = INK.halo;
    }

  for (const range of RANGES) {
    const peaks = range.peaks.map(([x, h]) => [Math.round(x! * cols), Math.round(h! * rows * (narrow ? 0.72 : 1))] as const);
    for (let i = 0; i < cols; i++) {
      let peak = peaks[0]!;
      let h = 0;
      for (const p of peaks) {
        const reach = p[1] - Math.abs(i - p[0]);
        if (reach > h) [h, peak] = [reach, p];
      }
      const lit = (i - peak[0]) * (sunX - peak[0]) > 0;
      for (let k = 0; k < h; k++) {
        const j = rows - h + k;
        let tone = range.tone * (lit ? 0.6 : 1.08) * (1 - range.fade * Math.min(1, (k / (rows * 0.55)) * 1.35));
        // The snow line zigzags instead of ending in a straight cut
        if (range.snow && peak === peaks[0] && k < rows * range.snow + ((i * 7) % 5)) tone = lit ? 0.02 : 0.3;
        grid[j * cols + i] = k === 0 || tone > threshold(i, j) ? range.ink : 0;
      }
    }
  }

  // Ground: one dark mass rising from the bottom edge, thinning into the mountains' mist
  const band = Math.round(rows * 0.26);
  for (let k = 0; k < band; k++) {
    const j = rows - 1 - k;
    const tone = (1 - k / band) ** 2.4 * 1.3;
    for (let i = 0; i < cols; i++) if (tone > threshold(i, j)) grid[j * cols + i] = k < band * 0.42 ? INK.ground : INK.near;
  }

  const ratio = devicePixelRatio || 1;
  element.width = Math.round(width * ratio);
  element.height = Math.round(height * ratio);
  const context = element.getContext("2d")!;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  INK_COLORS.forEach((color, index) => {
    context.fillStyle = color;
    context.beginPath();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (grid[j * cols + i] === index + 1) context.rect(i * cell, top + j * cell, cell, cell);
    context.fill();
  });

  const size = tile * cell;
  const sunLeft = (sunX - (tile - 1) / 2) * cell;
  const sunTop = top + (sunY - (tile - 1) / 2) * cell;
  for (let y = -3; y <= 3; y++)
    for (let x = -3; x <= 3; x++) {
      const d = Math.abs(x) + Math.abs(y);
      if (d > 3) continue;
      const [left, up] = [sunLeft + x * size, sunTop + y * size];
      context.fillStyle = BRAND_TILES[d]!;
      context.fillRect(left, up, size, size);
      context.fillStyle = "rgb(255 255 255 / 0.14)";
      context.fillRect(left, up, size, 1);
      context.fillRect(left, up, 1, size);
      context.fillStyle = "rgb(0 0 0 / 0.16)";
      context.fillRect(left, up + size - 1, size, 1);
      context.fillRect(left + size - 1, up, 1, size);
    }
};

let observer: ResizeObserver | undefined;
onMounted(() => {
  observer = new ResizeObserver(() => paint(canvas.value!));
  observer.observe(canvas.value!);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <canvas ref="canvas" class="block w-full" aria-hidden="true" />
</template>
