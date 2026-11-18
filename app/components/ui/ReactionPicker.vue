<script setup lang="ts">
import type { PopoverProps } from "@nuxt/ui";

// The reactions there are, opened from whatever is in the slot, with the ones already given marked. Picking one closes
// it; what a pick does (give it, take it back, swap it) is the caller's.
defineProps<{ given: ReactionKey[]; content?: PopoverProps["content"] }>();
const emit = defineEmits<{ pick: [reaction: ReactionKey] }>();

const open = defineModel<boolean>("open", { default: false });

const pick = (reaction: ReactionKey) => {
  open.value = false;
  emit("pick", reaction);
};
</script>

<template>
  <UPopover v-model:open="open" :content="content">
    <slot />

    <template #content>
      <div class="flex gap-0.5 p-1">
        <button
          v-for="(emoji, reaction) in REACTIONS"
          :key="reaction"
          type="button"
          class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-lg leading-none"
          :class="given.includes(reaction) ? 'bg-blue-50 ring ring-blue-500/30 ring-inset hover:bg-blue-100' : 'hover:bg-black/5'"
          :aria-pressed="given.includes(reaction)"
          @click="pick(reaction)">
          {{ emoji }}
        </button>
      </div>
    </template>
  </UPopover>
</template>
