<script setup lang="ts">
defineProps<{ active?: boolean }>();
</script>

<template>
  <aside
    class="[container-type:size] relative m-3 mr-0 hidden flex-col justify-between overflow-hidden rounded-2xl bg-linear-to-b from-night-from to-night-to p-10 text-white lg:flex">
    <UiBrandField
      :active="active"
      class="absolute"
      style="--t: min(100cqh / 9, 100cqw / 8); width: calc(var(--t) * 23); left: calc(62cqw - var(--t) * 11.5); top: calc(36cqh - var(--t) * 11.5)" />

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
