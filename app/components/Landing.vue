<script setup lang="ts">
useSeoMeta({ title: "Skarp - Ekip operasyonları için talep ve proje yönetimi" });

const config = useRuntimeConfig();
const ua = import.meta.server ? (useRequestHeaders(["user-agent"])["user-agent"] ?? "") : navigator.userAgent;
const platform = /Windows/i.test(ua) ? "win" : /Macintosh|MacIntel|MacPPC|Mac68K/i.test(ua) ? "mac" : "";
const download =
  platform === "win"
    ? { href: `/downloads/Skarp-${config.public.version}-win-x64-setup.exe`, label: "Windows için indir", icon: "/windows.svg" }
    : { href: `/downloads/Skarp-${config.public.version}-mac-arm64.dmg`, label: platform === "mac" ? "Mac için indir" : "İndir", icon: platform === "mac" ? "/apple.svg" : "" };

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
        <img src="/logo.svg" alt="Skarp" class="mx-auto size-24 rounded-full" />
      </div>

      <h1 id="landing-title" class="text-4xl font-light">Skarp</h1>

      <p class="text-black/60">
        Ekip operasyonlarını düzenleyin, süreçleri hızlandırın, sonuçları netleştirin. Tüm talep ve proje akışlarını tek merkezden yönetin, öncelikleri netleştirin ve ekip
        verimliliğini artırın. İş süreçlerini daha düzenli, hızlı ve ölçülebilir hale getirin; ilerlemeyi şeffaf şekilde takip edin.
      </p>

      <div class="mt-9 flex items-center justify-center gap-3">
        <NuxtLink
          to="/login"
          class="inline-flex cursor-pointer rounded-full bg-zinc-900 px-6 py-2 font-semibold text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]">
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

    <footer class="mt-20 flex justify-between text-black/50">
      <div class="flex flex-col gap-1 text-left">
        <p><strong>Skarp LLC.</strong></p>
        <p>© {{ new Date().getFullYear() }} Skarp. All rights reserved.</p>
        <a href="https://quran.com/ali-imran/139" target="_blank" rel="noopener noreferrer" class="mt-1 text-xs text-black/30 transition hover:text-black"
          >Eğer gerçekten inanmışsanız en üstün olan sizsiniz 3:139</a
        >
      </div>
      <nav class="flex flex-col gap-1 text-right">
        <a href="#özellikler" class="transition hover:underline"> Özellikler </a>
        <a href="#fiyatlandırma" class="transition hover:underline"> Fiyatlandırma </a>
        <NuxtLink to="/changelog" class="transition hover:underline"> Changelog </NuxtLink>
      </nav>
    </footer>
  </section>
</template>
