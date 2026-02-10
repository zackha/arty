<script setup lang="ts">
const landingCapabilities = [
  {
    icon: "i-akar-icons-paper-airplane",
    title: "Merkezi Talep Yönetimi",
    description: "Tüm talepleri tek merkezde yönetin, süreci baştan sona görünür kılın.",
  },
  {
    icon: "i-akar-icons-circle-check",
    title: "Durum ve Öncelik Kontrolü",
    description: "Kritik işleri öne çıkarın, süreçleri kontrollü ve planlı ilerletin.",
  },
  {
    icon: "i-akar-icons-share-arrow",
    title: "Gerçek Zamanlı İşbirliği",
    description: "Ekip içi iletişimi hızlandırın ve karar süreçlerini netleştirin.",
  },
  {
    icon: "i-akar-icons-file",
    title: "Bağlamlı Zaman Akışı",
    description: "Dosyalar ve geçmiş adımlarla sürecin tamamını tek ekranda izleyin.",
  },
  {
    icon: "i-akar-icons-people-group",
    title: "Rol Bazlı Yetkilendirme",
    description: "Erişim ve sorumlulukları netleştirerek ekip koordinasyonunu güçlendirin.",
  },
  {
    icon: "i-akar-icons-fork-right",
    title: "Çoklu Organizasyon Yapısı",
    description: "Farklı ekip ve projeleri tek sistem içinde düzenli şekilde yönetin.",
  },
  {
    icon: "i-akar-icons-chat-dots",
    title: "Entegre İletişim",
    description: "Anlık mesajlaşma ile bilgi akışını hızlandırın ve bağlam kaybını önleyin.",
  },
];
</script>

<template>
  <section class="mx-auto max-w-3xl px-6 py-16 text-zinc-900">
    <!-- Header -->
    <header class="text-center space-y-5">
      <div class="inline-flex items-center">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="text-zinc-900 size-12"
          aria-label="Logo"
        >
          <path stroke="none" d="M0 0h24v24H0z" fill="none"></path>
          <path
            d="M12.432 17.949c.863 1.544 2.589 1.976 4.13 1.112c1.54 -.865 1.972 -2.594 1.048 -4.138c-.185 -.309 -.309 -.556 -.494 -.74c.247 .06 .555 .06 .925 .06c1.726 0 2.959 -1.234 2.959 -2.963c0 -1.73 -1.233 -2.965 -3.02 -2.965c-.37 0 -.617 0 -.925 .062c.185 -.185 .308 -.432 .493 -.74c.863 -1.545 .431 -3.274 -1.048 -4.138c-1.541 -.865 -3.205 -.433 -4.13 1.111c-.185 .309 -.308 .556 -.432 .803c-.123 -.247 -.246 -.494 -.431 -.803c-.802 -1.605 -2.528 -2.038 -4.007 -1.173c-1.541 .865 -1.973 2.594 -1.048 4.137c.185 .31 .308 .556 .493 .741c-.246 -.061 -.555 -.061 -.924 -.061c-1.788 0 -3.021 1.235 -3.021 2.964c0 1.729 1.233 2.964 3.02 2.964"
          ></path>
          <path d="M4.073 21c4.286 -2.756 5.9 -5.254 7.927 -9"></path>
        </svg>
      </div>

      <h1 id="landing-title" class="text-2xl font-semibold text-zinc-900">minimal</h1>

      <p class="text-sm text-black/60">
        Ekip operasyonlarını düzenleyin, süreçleri hızlandırın, sonuçları netleştirin. Tüm talep ve proje akışlarını tek merkezden yönetin, öncelikleri netleştirin ve ekip
        verimliliğini artırın. İş süreçlerini daha düzenli, hızlı ve ölçülebilir hale getirin; ilerlemeyi şeffaf şekilde takip edin.
      </p>

      <div class="flex items-center justify-center gap-3 mt-9">
        <NuxtLink
          to="/login"
          class="inline-flex rounded-full bg-zinc-900 px-6 py-2 font-semibold text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]"
        >
          Giriş Yap
        </NuxtLink>
        <NuxtLink
          to="/"
          class="inline-flex rounded-full border border-zinc-300 bg-white px-6 py-2 font-semibold text-zinc-900 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-100 active:translate-y-0 active:scale-[0.99]"
        >
          İndir
        </NuxtLink>
      </div>
    </header>

    <!-- Product Preview -->
    <main class="mt-12 space-y-12">
      <div
        class="group relative overflow-hidden rounded-2xl shadow-lg transition-all duration-500 ease-out hover:-translate-y-1 hover:shadow-2xl hover:shadow-zinc-900/10 transform-gpu"
        style="aspect-ratio: 5 / 3; transition-delay: 160ms"
      >
        <!-- Background (Light) -->
        <img
          src="https://s3.sql.studio/website/aqua.webp"
          alt=""
          aria-hidden="true"
          class="absolute inset-0 block h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />

        <!-- Blur + Ring Layer -->
        <div class="absolute inset-0 size-full ring-1 ring-inset ring-white rounded-xl blur-xs"></div>
        <div class="absolute inset-0 size-full ring-1 ring-inset ring-white/40 ring-foreground/10 rounded-2xl"></div>

        <!-- Screenshot (Light) -->
        <img
          src="https://s3.sql.studio/website/app.webp"
          alt="Raysdesk uygulama arayüzü"
          class="relative block w-full transition-transform duration-700 ease-out group-hover:scale-[1.015]"
        />
      </div>

      <!-- Özellikler -->
      <section id="özellikler" class="mt-12">
        <ul class="mx-auto max-w-xl space-y-6">
          <li v-for="item in landingCapabilities" :key="item.title" class="flex items-start gap-4">
            <UIcon :name="item.icon" class="size-4.5" aria-hidden="true" />
            <div>
              <h3 class="text-sm font-semibold">
                {{ item.title }}
              </h3>
              <p class="mt-1 text-black/60">
                {{ item.description }}
              </p>
            </div>
          </li>
        </ul>
      </section>

      <!-- Fiyatlandırma -->
      <section id="fiyatlandırma" class="grid gap-5 md:grid-cols-2 mt-14">
        <!-- Ücretsiz Plan -->
        <article class="rounded-2xl border bg-white/30 border-black/15 p-6">
          <h3 class="text-base font-semibold">Ücretsiz</h3>

          <p class="mt-3 text-xl font-semibold">
            $0
            <small class="ml-1 text-xs font-normal text-black/50"> / her zaman </small>
          </p>

          <p class="mt-3 text-black/60">Temel ticket operasyonu ve ekip içi iletişim için başlangıç planı.</p>

          <ul class="mt-4 space-y-1 pl-4 list-disc">
            <li>200 Talep oluşturma</li>
            <li>Durum ve öncelik yönetimi</li>
            <li>Yorumlar ve talep zaman akışı</li>
            <li>Rol bazlı ekip yönetimi</li>
            <li>5 kullanıcı</li>
            <li>1 organizasyon</li>
          </ul>

          <NuxtLink
            to="/login"
            class="mt-6 inline-flex rounded-full bg-zinc-900 px-6 py-2 font-semibold text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]"
          >
            Başla
          </NuxtLink>
        </article>

        <!-- Pro Plan -->
        <article class="rounded-2xl border bg-white/30 border-black/15 p-6">
          <h3 class="text-base font-semibold">Pro</h3>

          <p class="mt-3 text-xl font-semibold">
            $3
            <small class="ml-1 text-xs font-normal text-black/50"> Kullanıcı başına / aylık </small>
          </p>

          <p class="mt-3 text-black/60">Büyüyen ekipler için ölçeklenmiş destek ve gelişmiş kullanım.</p>

          <ul class="mt-4 space-y-1 pl-4 list-disc">
            <li>Ücretsiz plandaki tüm özellikler</li>
            <li>Sınırsız dosya ekleri</li>
            <li>DM ve grup mesajlaşması</li>
            <li>Öncelikli destek</li>
            <li>Yeni premium özelliklere erken erişim</li>
            <li>Sınırsız kullanıcı</li>
            <li>Sınırsız organizasyon</li>
          </ul>

          <NuxtLink
            to="/login"
            class="mt-6 inline-flex rounded-full bg-zinc-900 px-6 py-2 font-semibold text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]"
          >
            Pro'ya Geç
          </NuxtLink>
        </article>
      </section>
    </main>

    <!-- Footer -->
    <footer class="text-center flex-col mt-20">
      <nav class="flex flex-wrap items-center justify-center gap-4 text-zinc-600">
        <a href="#özellikler" class="underline-offset-4 decoration-transparent transition-all duration-200 hover:text-zinc-900 hover:underline hover:decoration-current">
          Özellikler
        </a>
        <a href="#fiyatlandırma" class="underline-offset-4 decoration-transparent transition-all duration-200 hover:text-zinc-900 hover:underline hover:decoration-current">
          Fiyatlandırma
        </a>
        <a href="#" class="underline-offset-4 decoration-transparent transition-all duration-200 hover:text-zinc-900 hover:underline hover:decoration-current"> Changelog </a>
      </nav>

      <p class="mt-4 text-[11px] text-zinc-500">© {{ new Date().getFullYear() }} rA9 — Ekip verimliliği için temiz bir sistem</p>
      <div class="eksen text-6xl py-20">
        Eğer <br />
        gerçekten <br />
        inanmışsanız <br />
        en üstün <br />
        olan <br />
        sizsiniz <br />
        3:139 <br />
      </div>
    </footer>
  </section>
</template>

<style>
.eksen {
  text-rendering: optimizeLegibility;
  color: #e6e6e6;
  text-shadow:
    1px -1px 0 #ffffff,
    -1px 2px 1px #737272,
    -2px 4px 1px #767474,
    -3px 6px 1px #787777,
    -4px 8px 1px #7b7a7a,
    -5px 10px 1px #7f7d7d,
    -6px 12px 1px #828181,
    -7px 14px 1px #868585,
    -8px 16px 1px #8b8a89,
    -9px 18px 1px #8f8e8d,
    -10px 20px 1px #949392,
    -11px 22px 1px #999897,
    -12px 24px 1px #9e9c9c,
    -13px 26px 1px #a3a1a1,
    -14px 28px 1px #a8a6a6,
    -15px 30px 1px #adabab,
    -16px 32px 1px #b2b1b0,
    -17px 34px 1px #b7b6b5,
    -18px 36px 1px #bcbbba,
    -19px 38px 1px #c1bfbf,
    -20px 40px 1px #c6c4c4,
    -21px 42px 1px #cbc9c8,
    -22px 44px 1px #cfcdcd,
    -23px 46px 1px #d4d2d1,
    -24px 48px 1px #d8d6d5,
    -25px 50px 1px #dbdad9,
    -26px 52px 1px #dfdddc,
    -27px 54px 1px #e2e0df,
    -28px 56px 1px #e4e3e2;
}
</style>
