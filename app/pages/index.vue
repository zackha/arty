<script setup lang="ts">
const session = useUserSession();
</script>

<template>
  <pre class="border p-2">{{ session }}</pre>
</template>
