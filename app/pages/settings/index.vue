<script setup lang="ts">
const { data } = await useFetch("/api/org/overview");
</script>

<template>
  <div>
    <pre>{{ data }}</pre>
  </div>
</template>
