<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    items: any[];
    maxSize?: number;
    muted?: boolean;
  }>(),
  {
    maxSize: 1024 * 1024,
    muted: false,
  },
);

const emit = defineEmits<{
  (e: "remove", payload: { index: number; item: any }): void;
}>();
</script>

<template>
  <div v-if="items.length" class="flex flex-wrap gap-2" :class="muted ? 'text-black/60' : ''">
    <div
      v-for="(item, index) in items"
      :key="item.id || `${item.name || 'file'}-${item.size || 0}-${index}`"
      class="flex items-center gap-2 rounded-full border border-black/15 px-1.5 py-1 pl-2 transition hover:bg-black/5">
      <component
        :is="item.url ? 'a' : 'div'"
        class="inline-flex items-center gap-2 truncate"
        :href="item.url || undefined"
        :target="item.url ? '_blank' : undefined"
        :rel="item.url ? 'noreferrer' : undefined"
        @click="item.url ? undefined : $event.preventDefault()">
        <UIcon name="i-akar-icons-file" class="size-2.5 shrink-0" />
        <p class="inline-flex items-center gap-1 truncate">
          <span class="max-w-80 truncate">{{ item.name || "Dosya" }}</span>
          <span v-if="(item.size || 0) > maxSize" class="truncate text-red-600">1MB ustu</span>
        </p>
      </component>

      <button
        type="button"
        class="flex size-3.5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/10 transition hover:bg-black/15"
        @click.stop.prevent="emit('remove', { index, item })">
        <UIcon class="size-2.5 text-black/40" name="i-akar-icons-x-small" />
      </button>
    </div>
  </div>
</template>
