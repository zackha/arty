<script setup lang="ts">
defineEmits<{
  (e: "open"): void;
}>();
</script>

<template>
  <UTooltip :content="{ side: 'right' }" text="Ayarlar">
    <button type="button" class="rail-button" @click="$emit('open')">
      <UiSystemIcon name="gearshape" weight="semibold" class="size-6" />
    </button>
  </UTooltip>
</template>
