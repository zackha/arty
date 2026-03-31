<script setup lang="ts">
const { data: releases } = useLazyFetch<GitHubRelease[]>("/api/releases", { default: () => [] });
const ua = import.meta.server ? (useRequestHeaders(["user-agent"])["user-agent"] ?? "") : navigator.userAgent;
const platform = /Windows/i.test(ua) ? "win" : /Macintosh|MacIntel|MacPPC|Mac68K/i.test(ua) ? "mac" : "";
const download = computed(() => {
  const release = releases.value?.[0];
  const asset = release?.assets?.find(({ name }) => (platform === "mac" ? /mac|dmg/i.test(name) : platform === "win" ? /win|exe/i.test(name) : false));
  return {
    href: asset?.browser_download_url || release?.html_url || "https://github.com/zackha/raysdesk/releases",
    label: platform === "mac" ? "Mac için indir" : platform === "win" ? "Windows için indir" : "İndir",
    icon: platform === "mac" ? "/apple.svg" : platform === "win" ? "/windows.svg" : "",
  };
});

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
    <header class="space-y-5 text-center">
      <div class="inline-flex items-center">
        <img src="/eye.png" alt="Eye" class="mx-auto size-24 rounded-full" />
      </div>

      <h1 id="landing-title" class="text-4xl font-light">Skarp</h1>

      <p class="text-black/60">
        Ekip operasyonlarını düzenleyin, süreçleri hızlandırın, sonuçları netleştirin. Tüm talep ve proje akışlarını tek merkezden yönetin, öncelikleri netleştirin ve ekip
        verimliliğini artırın. İş süreçlerini daha düzenli, hızlı ve ölçülebilir hale getirin; ilerlemeyi şeffaf şekilde takip edin.
      </p>

      <div class="mt-9 flex items-center justify-center gap-3">
        <NuxtLink
          to="/login"
          class="inline-flex rounded-full bg-zinc-900 px-6 py-2 font-semibold text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]">
          Giriş Yap
        </NuxtLink>
        <a
          :href="download.href"
          target="_blank"
          rel="noopener noreferrer"
          class="rounded-full bg-white px-5 py-2 font-semibold text-zinc-900 shadow transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-100 active:translate-y-0 active:scale-[0.99]">
          <div class="mt-0.5 flex items-center gap-3">
            <img v-if="download.icon" :src="download.icon" alt="" aria-hidden="true" class="-mt-0.5 h-4" />
            <span>{{ download.label }}</span>
          </div>
        </a>
      </div>
    </header>

    <main class="mt-12 space-y-12">
      <div
        class="group relative transform-gpu overflow-hidden rounded-2xl shadow-lg transition-all duration-500 ease-out hover:-translate-y-1 hover:shadow-2xl hover:shadow-zinc-900/10"
        style="aspect-ratio: 5 / 3; transition-delay: 160ms">
        <img
          src="https://s3.sql.studio/website/aqua.webp"
          alt=""
          aria-hidden="true"
          class="absolute inset-0 block h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" />

        <div class="absolute inset-0 size-full rounded-xl ring-1 ring-white blur-xs ring-inset"></div>
        <div class="ring-foreground/10 absolute inset-0 size-full rounded-2xl ring-1 ring-white/40 ring-inset"></div>

        <img
          src="https://s3.sql.studio/website/app.webp"
          alt="Skarp uygulama arayüzü"
          class="relative block w-full transition-transform duration-700 ease-out group-hover:scale-[1.015]" />
      </div>

      <section id="özellikler" class="mt-12">
        <ul class="mx-auto max-w-xl space-y-6">
          <li v-for="item in landingCapabilities" :key="item.title" class="flex items-start gap-4">
            <UIcon :name="item.icon" class="size-4.5" aria-hidden="true" />
            <div>
              <h3 class="font-semibold">
                {{ item.title }}
              </h3>
              <p class="mt-1 text-black/60">
                {{ item.description }}
              </p>
            </div>
          </li>
        </ul>
      </section>

      <section id="fiyatlandırma" class="mt-14 grid gap-5 md:grid-cols-2">
        <article class="rounded-2xl border border-black/15 bg-white/30 p-6">
          <h3 class="text-base font-semibold">Ücretsiz</h3>

          <p class="mt-3 text-xl font-semibold">
            $0
            <small class="ml-1 font-normal text-black/50"> / her zaman </small>
          </p>

          <p class="mt-3 text-black/60">Temel ticket operasyonu ve ekip içi iletişim için başlangıç planı.</p>

          <ul class="mt-4 list-disc space-y-1 pl-4">
            <li>200 Talep oluşturma</li>
            <li>Durum ve öncelik yönetimi</li>
            <li>Yorumlar ve talep zaman akışı</li>
            <li>Rol bazlı ekip yönetimi</li>
            <li>5 kullanıcı</li>
            <li>1 organizasyon</li>
          </ul>

          <NuxtLink
            to="/login"
            class="mt-6 inline-flex rounded-full bg-zinc-900 px-6 py-2 font-semibold text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]">
            Başla
          </NuxtLink>
        </article>

        <article class="rounded-2xl border border-black/15 bg-white/30 p-6">
          <h3 class="text-base font-semibold">Pro</h3>

          <p class="mt-3 text-xl font-semibold">
            $3
            <small class="ml-1 font-normal text-black/50"> Kullanıcı başına / aylık </small>
          </p>

          <p class="mt-3 text-black/60">Büyüyen ekipler için ölçeklenmiş destek ve gelişmiş kullanım.</p>

          <ul class="mt-4 list-disc space-y-1 pl-4">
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
            class="mt-6 inline-flex rounded-full bg-zinc-900 px-6 py-2 font-semibold text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]">
            Pro'ya Geç
          </NuxtLink>
        </article>
      </section>
    </main>

    <footer class="mt-20 flex-col text-center">
      <nav class="flex flex-wrap items-center justify-center gap-4 text-zinc-600">
        <a href="#özellikler" class="decoration-transparent underline-offset-4 transition-all duration-200 hover:text-zinc-900 hover:underline hover:decoration-current">
          Özellikler
        </a>
        <a href="#fiyatlandırma" class="decoration-transparent underline-offset-4 transition-all duration-200 hover:text-zinc-900 hover:underline hover:decoration-current">
          Fiyatlandırma
        </a>
        <NuxtLink to="/changelog" class="decoration-transparent underline-offset-4 transition-all duration-200 hover:text-zinc-900 hover:underline hover:decoration-current">
          Changelog
        </NuxtLink>
      </nav>

      <p class="mt-4 text-zinc-500">© {{ new Date().getFullYear() }} Skarp — Ekip verimliliği için temiz bir sistem</p>
      <div class="a3-139 py-20 text-6xl">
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
.a3-139 {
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
