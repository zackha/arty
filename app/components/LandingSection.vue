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
    <header class="text-center">
      <div class="inline-flex items-center">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="size-9">
          <!-- Şirket verimliliğinin yükselişini temsil eden logo -->
          <g fill="none" fill-rule="evenodd">
            <path
              d="m12.594 23.258l-.012.002l-.071.035l-.02.004l-.014-.004l-.071-.036q-.016-.004-.024.006l-.004.01l-.017.428l.005.02l.01.013l.104.074l.015.004l.012-.004l.104-.074l.012-.016l.004-.017l-.017-.427q-.004-.016-.016-.018m.264-.113l-.014.002l-.184.093l-.01.01l-.003.011l.018.43l.005.012l.008.008l.201.092q.019.005.029-.008l.004-.014l-.034-.614q-.005-.019-.02-.022m-.715.002a.02.02 0 0 0-.027.006l-.006.014l-.034.614q.001.018.017.024l.015-.002l.201-.093l.01-.008l.003-.011l.018-.43l-.003-.012l-.01-.01z"
            />
            <path
              fill="currentColor"
              d="M20 3a2 2 0 0 1 1.995 1.85L22 5v14a2 2 0 0 1-1.85 1.995L20 21H4a2 2 0 0 1-1.995-1.85L2 19v-5a2 2 0 0 1 1.85-1.995L4 12h4v-2a2 2 0 0 1 1.85-1.995L10 8h4V5a2 2 0 0 1 1.85-1.995L16 3zm0 2h-4v14h4zm-6 5h-4v9h4zm-6 4H4v5h4z"
            />
          </g>
        </svg>
      </div>

      <h1 class="mt-4 text-2xl font-semibold tracking-tight">Hızlı süreçler, ölçülebilir sonuçlar</h1>

      <p class="mt-2 text-sm text-black/60">
        Ekip operasyonlarını düzenleyin, süreçleri hızlandırın, sonuçları netleştirin. Tüm talep ve proje akışlarını tek merkezden yönetin, öncelikleri netleştirin ve ekip
        verimliliğini artırın. İş süreçlerini daha düzenli, hızlı ve ölçülebilir hale getirin; ilerlemeyi şeffaf şekilde takip edin.
      </p>

      <div class="mt-6 flex items-center justify-center gap-3">
        <NuxtLink
          to="/login"
          class="inline-flex rounded-full bg-zinc-900 px-4 py-2 font-medium text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]"
        >
          Giriş Yap
        </NuxtLink>
        <NuxtLink
          to="/"
          class="inline-flex rounded-full border border-zinc-300 bg-white px-4 py-2 font-medium text-zinc-900 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-100 active:translate-y-0 active:scale-[0.99]"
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
            class="mt-6 inline-flex rounded-full bg-zinc-900 px-4 py-2 font-medium text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]"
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
            class="mt-6 inline-flex rounded-full bg-zinc-900 px-4 py-2 font-medium text-white transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-zinc-700 active:translate-y-0 active:scale-[0.99]"
          >
            Pro'ya Geç
          </NuxtLink>
        </article>
      </section>
    </main>

    <!-- Footer -->
    <footer class="mt-16 text-center">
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
    </footer>
  </section>
</template>
