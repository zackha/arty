<template>
  <div>
    <form class="flex flex-col gap-3">
      <input required maxlength="100" autocomplete="name" placeholder="Organizasyon adı" class="border border-black/20 px-3 py-2" />
      <input type="email" required maxlength="255" autocomplete="email" placeholder="Email" class="border border-black/20 px-3 py-2" />
      <input type="password" required minlength="8" maxlength="200" autocomplete="new-password" placeholder="Şifre" class="border border-black/20 px-3 py-2" />
      <button type="submit" class="cursor-pointer bg-red-600 hover:bg-red-500 text-white p-3 font-semibold disabled:opacity-50">Hesap oluştur</button>
    </form>
    <p class="mt-4">
      Zaten hesabın var mı?
      <NuxtLink to="/login" class="underline">Giriş yap</NuxtLink>
    </p>
  </div>
</template>
