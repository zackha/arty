<template>
  <main class="grid min-h-screen place-items-center bg-black px-6 text-green-500">
    <div class="font-mono">
      <pre class="m-0">
hata 404
sayfa bulunamadi: {{ useRoute().fullPath }}

> geri donmek icin:
</pre
      >
      <NuxtLink class="mt-2 inline-block border border-current px-2.5 py-1" to="/"> ana sayfa </NuxtLink>
    </div>
  </main>
</template>
