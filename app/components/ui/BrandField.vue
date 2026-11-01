<script setup lang="ts">
// The app icon at scale (build/arty.icon): a diamond of tiles lit from its centre, each ring |x| + |y| one step dimmer.
// Light travels outward from the centre: one beat every few seconds, quicker while the page waits on something (`active`).
defineProps<{ active?: boolean }>();

const REACH = 10;
const bloom = useId();

const ring = (d: number, tile: (x: number, y: number) => string) => {
  let path = "";
  for (let y = -d; y <= d; y++) {
    const x = d - Math.abs(y);
    path += tile(x, y);
    if (x) path += tile(-x, y);
  }
  return path;
};

const rings = Array.from({ length: REACH + 1 }, (_, d) => ({
  d,
  fill: ring(d, (x, y) => `M${x} ${y}h1v1h-1z`),
  light: ring(d, (x, y) => `M${x} ${y + 1}V${y}H${x + 1}`),
  shade: ring(d, (x, y) => `M${x + 1} ${y}V${y + 1}H${x}`),
}));
</script>

<template>
  <svg viewBox="-11 -11 23 23" shape-rendering="crispEdges" aria-hidden="true">
    <defs>
      <radialGradient :id="bloom" gradientUnits="userSpaceOnUse" cx="0.5" cy="0.5" r="5.2">
        <stop offset="0" stop-color="#5aaaff" stop-opacity="0.13" />
        <stop offset="1" stop-color="#5aaaff" stop-opacity="0" />
      </radialGradient>
    </defs>

    <g v-for="r in rings" :key="r.d">
      <template v-if="r.d < BRAND_TILES.length">
        <path :d="r.fill" :fill="BRAND_TILES[r.d]" />
        <path :d="r.light" fill="none" stroke="#fff" stroke-opacity="0.14" vector-effect="non-scaling-stroke" />
        <path :d="r.shade" fill="none" stroke="#000" stroke-opacity="0.16" vector-effect="non-scaling-stroke" />
      </template>
      <path v-else :d="r.fill" fill="none" stroke="#fff" :stroke-opacity="0.03 - (r.d - 4) * 0.0045" vector-effect="non-scaling-stroke" />
      <path
        class="brand-wave"
        :class="{ active }"
        :d="r.fill"
        :fill="r.d < BRAND_TILES.length ? '#bee2ff' : '#fff'"
        :style="{ '--ring-delay': `${r.d * 83}ms`, '--peak': r.d < BRAND_TILES.length ? 0.55 : 0.05 }" />
    </g>

    <rect x="-11" y="-11" width="23" height="23" :fill="`url(#${bloom})`" />
  </svg>
</template>
