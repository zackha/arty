<template>
  <div class="mx-auto max-w-xl px-4 my-6">
    <AppHeader />
    <main class="border border-dotted border-t-0 p-6">
      <NuxtPage />
    </main>
    <AppFooter />
  </div>
</template>

<style>
.page-enter-active,
.page-leave-active {
  transition: opacity 250ms;
}
.page-enter-from,
.page-leave-to {
  opacity: 0;
}
</style>
