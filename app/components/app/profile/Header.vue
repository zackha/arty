<script setup lang="ts">
defineProps<{
  title: string;
}>();
</script>

<template>
  <p class="font-semibold">{{ title }}</p>
</template>
