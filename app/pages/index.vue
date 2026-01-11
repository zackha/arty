<template>
  <div class="min-h-screen flex items-center justify-center p-6">
    <div class="w-full max-w-md border border-black/10 rounded-2xl p-6 flex flex-col gap-3">
      <h1 class="text-xl font-semibold">RaysDesk</h1>
      <p class="text-sm opacity-70">Devam etmek için giriş yap veya kayıt ol.</p>

      <NuxtLink to="/login" class="border border-black rounded-xl px-4 py-2 text-center font-medium"> Giriş </NuxtLink>

      <NuxtLink to="/register" class="border border-black/15 rounded-xl px-4 py-2 text-center font-medium"> Kayıt </NuxtLink>
    </div>
  </div>
</template>
