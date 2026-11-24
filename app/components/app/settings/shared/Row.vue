<script setup lang="ts">
// One line of a grouped form: its label and a line under it, `icon` before and the control after. macOS 27's heights:
// 38pt (a 24pt button fits it), 44 with an icon, 54 for a person or an app (`tall`), 32 for a checklist (`compact`).
// As a button or a link it opens something, which `accessory` shows: a chevron for a pane or a sheet, an arrow for
// something outside.
const props = withDefaults(
  defineProps<{
    label?: string;
    description?: string;
    as?: "div" | "label" | "button" | "a";
    accessory?: "chevron" | "external";
    size?: "compact" | "tall";
  }>(),
  { label: undefined, description: undefined, as: "div", accessory: undefined, size: undefined },
);

// Slots aren't reactive, so this is read on every render rather than cached
const slots = useSlots();
const height = () => (props.size === "tall" ? "min-h-13.5 py-1.75" : props.size === "compact" ? "min-h-8 py-1.5" : slots.icon ? "min-h-11 py-1.75" : "min-h-9.5 py-1.75");
</script>

<template>
  <component
    :is="as"
    :type="as === 'button' ? 'button' : undefined"
    class="relative flex w-full items-center gap-2.5 px-2.5 text-left not-first:before:absolute not-first:before:inset-x-2.5 not-first:before:top-0 not-first:before:h-px not-first:before:bg-black/8 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-500/60"
    :class="[height(), (as === 'button' || as === 'a') && 'cursor-pointer active:bg-black/3.5']">
    <slot name="icon" />

    <span class="flex min-w-0 flex-1 flex-col">
      <span class="truncate"
        ><slot name="label">{{ label }}</slot></span
      >
      <span v-if="description || $slots.description" class="mt-px text-xs text-black/50">
        <slot name="description">{{ description }}</slot>
      </span>
    </span>

    <slot />

    <UiSystemIcon v-if="accessory" :name="accessory === 'chevron' ? 'chevron.right' : 'arrow.up.right'" weight="medium" class="size-3 shrink-0 text-black/25" />
  </component>
</template>
