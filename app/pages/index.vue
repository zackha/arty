<script setup lang="ts">
const session = useUserSession();
</script>

<template>
  <pre class="font-courier-prime">{{ session }}</pre>
</template>
