<template>
  <UApp>
    <div class="mx-auto max-w-xl px-4 my-6">
      <NuxtPage />
    </div>
  </UApp>
</template>

<style>
.page-enter-active,
.page-leave-active {
  transition: opacity 150ms;
}
.page-enter-from,
.page-leave-to {
  opacity: 0;
}
</style>
