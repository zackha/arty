<script setup lang="ts">
defineProps<{
  visible: boolean;
}>();

defineEmits<{
  (e: "open"): void;
}>();
</script>

<template>
  <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Ayarlar">
    <button
      v-if="visible"
      type="button"
      class="flex w-full cursor-pointer items-center justify-center rounded-xl p-2 text-black/60 transition hover:bg-zinc-800/10"
      @click="$emit('open')">
      <UiSystemIcon name="gearshape" weight="medium" class="size-6" />
    </button>
  </UTooltip>
</template>
