<script setup lang="ts">
defineEmits<{
  (e: "open"): void;
}>();
</script>

<template>
  <UTooltip :content="{ side: 'right' }" text="Ayarlar">
    <button type="button" class="flex w-full cursor-pointer items-center justify-center rounded-xl p-2 text-black/60 hover:bg-zinc-800/10" @click="$emit('open')">
      <UiSystemIcon name="gearshape" weight="medium" class="size-6" />
    </button>
  </UTooltip>
</template>
