<script setup lang="ts">
const session = useUserSession();
</script>

<template>
  <main>
    <h1>Home</h1>
    <p>
      <b>{{ session }}</b>
    </p>
  </main>
</template>
