<script setup lang="ts">
defineProps<{ arrow?: boolean; iconClass?: string }>();
const emit = defineEmits<{ pick: [color: string] }>();
const open = defineModel<boolean>("open", { default: false });
</script>

<template>
  <UPopover
    :arrow="arrow"
    v-model:open="open"
    :ui="{ content: 'rounded-full ring-0', arrow: 'stroke-0' }"
    :content="arrow ? { side: 'bottom', sideOffset: 0 } : { align: 'start' }">
    <UiSystemIcon
      name="paintpalette"
      weight="medium"
      class="size-5.5 cursor-pointer transition hover:text-black"
      :class="[iconClass, open ? 'text-black' : 'text-black/40']" />

    <template #content>
      <div class="flex flex-wrap gap-1 px-2 py-2">
        <button
          v-for="c in NOTE_COLORS"
          :key="c"
          type="button"
          class="size-5 cursor-pointer rounded-full border border-black/10 transition hover:opacity-50"
          :style="{ backgroundColor: c }"
          @click="emit('pick', c)" />
      </div>
    </template>
  </UPopover>
</template>
