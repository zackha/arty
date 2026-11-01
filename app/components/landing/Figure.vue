<script setup lang="ts">
// Figures drawn on the logo's grid: a diamond of tiles three steps out from its centre.
const props = defineProps<{ kind: "lit" | "line" | "pair" | "rings"; late?: boolean }>();

const INK = ["#111113", "rgb(17 17 19 / 0.6)", "rgb(17 17 19 / 0.28)"];
const GHOST = "rgb(17 17 19 / 0.06)";

const fill = (x: number, y: number, d: number) => {
  if (props.kind === "lit") return BRAND_TILES[d]!;
  if (props.kind === "rings") return INK[Math.min(2, d)]!;
  if (props.kind === "line") return x === 0 ? INK[Math.min(2, Math.floor((3 - y) / 2.4))]! : GHOST;
  return Math.abs(x + 1) + Math.abs(y) <= 1 ? INK[0]! : Math.abs(x - 1) + Math.abs(y) <= 1 ? INK[1]! : GHOST;
};

const tiles: { x: number; y: number; d: number; fill: string }[] = [];
for (let y = -3; y <= 3; y++)
  for (let x = -3; x <= 3; x++) {
    const d = Math.abs(x) + Math.abs(y);
    if (d <= 3) tiles.push({ x: x + 3, y: y + 3, d, fill: fill(x, y, d) });
  }
</script>

<template>
  <svg viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true">
    <template v-for="tile in tiles" :key="`${tile.x}:${tile.y}`">
      <rect :x="tile.x" :y="tile.y" width="1" height="1" :fill="tile.fill" />
      <rect
        v-if="kind === 'lit'"
        class="brand-wave"
        :x="tile.x"
        :y="tile.y"
        width="1"
        height="1"
        fill="#bee2ff"
        :style="{ '--ring-delay': `${(late ? 2500 : 0) + tile.d * 83}ms`, '--peak': 0.55 }" />
    </template>
  </svg>
</template>
