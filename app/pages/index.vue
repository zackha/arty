<script setup lang="ts">
const session = useUserSession();
</script>

<template>
  <div>
    <pre class="font-courier-prime">{{ session }}</pre>
  </div>
</template>
