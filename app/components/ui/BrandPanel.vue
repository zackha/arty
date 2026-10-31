<script setup lang="ts">
// The app icon at scale (build/arty.icon): a diamond of tiles lit from its centre, each ring |x| + |y| one step dimmer.
// Light travels outward from the centre: one beat every few seconds, quicker while the page waits on something (`active`).
defineProps<{ active?: boolean }>();

const LIT = ["#f4f8fb", "#4dabf7", "#0d79d0", "#09599b"];
const REACH = 10;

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
  <aside
    class="[container-type:size] relative m-3 mr-0 hidden flex-col justify-between overflow-hidden rounded-2xl bg-linear-to-b from-[#26343f] to-[#05141d] p-10 text-white lg:flex">
    <svg
      class="absolute"
      viewBox="-11 -11 23 23"
      shape-rendering="crispEdges"
      aria-hidden="true"
      style="--t: min(100cqh / 9, 100cqw / 8); width: calc(var(--t) * 23); left: calc(62cqw - var(--t) * 11.5); top: calc(36cqh - var(--t) * 11.5)">
      <defs>
        <radialGradient id="brand-bloom" gradientUnits="userSpaceOnUse" cx="0.5" cy="0.5" r="5.2">
          <stop offset="0" stop-color="#5aaaff" stop-opacity="0.13" />
          <stop offset="1" stop-color="#5aaaff" stop-opacity="0" />
        </radialGradient>
      </defs>

      <g v-for="r in rings" :key="r.d">
        <template v-if="r.d < LIT.length">
          <path :d="r.fill" :fill="LIT[r.d]" />
          <path :d="r.light" fill="none" stroke="#fff" stroke-opacity="0.14" vector-effect="non-scaling-stroke" />
          <path :d="r.shade" fill="none" stroke="#000" stroke-opacity="0.16" vector-effect="non-scaling-stroke" />
        </template>
        <path v-else :d="r.fill" fill="none" stroke="#fff" :stroke-opacity="0.03 - (r.d - 4) * 0.0045" vector-effect="non-scaling-stroke" />
        <path
          class="brand-wave"
          :class="{ active }"
          :d="r.fill"
          :fill="r.d < LIT.length ? '#bee2ff' : '#fff'"
          :style="{ '--ring-delay': `${r.d * 83}ms`, '--peak': r.d < LIT.length ? 0.55 : 0.05 }" />
      </g>

      <rect x="-11" y="-11" width="23" height="23" fill="url(#brand-bloom)" />
    </svg>

    <div class="relative flex items-center gap-2.5 text-[1.375rem] font-medium tracking-[-0.03em]">
      <img src="/logo.svg" alt="" class="size-7.5 invert select-none" />
      Arty
    </div>

    <p class="relative max-w-[15em] text-[min(5.25rem,9.2vh,7.9cqw)] leading-[1.02] tracking-[-0.036em] text-balance">
      <span class="text-white/58">Daha düzenli ve verimli ekip çalışması.</span>
      Hepsi tek yerde.
    </p>
  </aside>
</template>
