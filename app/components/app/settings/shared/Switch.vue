<script setup lang="ts">
// The mini switch macOS 27 puts on a grouped form's rows (HIG: a setting that takes effect at once): a 36×16 track and
// a 21×13 capsule knob that widens while held and clears to glass, as Liquid Glass controls do under a finger.
defineProps<{ label: string; disabled?: boolean }>();

const model = defineModel<boolean>({ required: true });
</script>

<template>
  <USwitch
    v-model="model"
    :aria-label="label"
    :disabled="disabled"
    :ui="{
      root: 'shrink-0',
      container: 'h-4',
      base: 'h-4 w-9 border-0 p-[0.09375rem] outline-blue-500/40 data-[state=checked]:bg-blue-500 data-[state=unchecked]:bg-black/10',
      thumb:
        'h-3.25 w-5.25 bg-white shadow-[0_0.5px_1.5px_rgb(0_0_0/0.28),0_0_0_0.5px_rgb(0_0_0/0.05)] transition-[translate,width,scale,background-color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-active/switch:w-6.25 group-active/switch:scale-120 group-active/switch:bg-white/45 group-active/switch:backdrop-blur-[1.5px] group-active/switch:shadow-[inset_0_0.5px_0_rgb(255_255_255/0.95),0_0_0_0.5px_rgb(0_0_0/0.1),0_3px_10px_rgb(0_0_0/0.16)] data-[state=checked]:translate-x-3 data-[state=checked]:group-active/switch:translate-x-2',
    }" />
</template>
