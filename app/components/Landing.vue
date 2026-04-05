<script setup lang="ts">
useSeoMeta({ title: "Skarp - Ekip operasyonları için talep ve proje yönetimi" });

const config = useRuntimeConfig();
const ua = import.meta.server ? (useRequestHeaders(["user-agent"])["user-agent"] ?? "") : navigator.userAgent;
const platform = /Windows/i.test(ua) ? "win" : /Macintosh|MacIntel|MacPPC|Mac68K/i.test(ua) ? "mac" : "";
const download =
  platform === "win"
    ? { href: `/downloads/Skarp-${config.public.version}-win-x64-setup.exe`, label: "Windows için indir", icon: "/windows-logo.svg" }
    : {
        href: `/downloads/Skarp-${config.public.version}-mac-arm64.dmg`,
        label: platform === "mac" ? "Mac için indir" : "İndir",
        icon: platform === "mac" ? "/apple-logo.svg" : "",
      };

onMounted(() => {
  const items = document.querySelectorAll<HTMLElement>(".landing-reveal");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
  );

  items.forEach((item, i) => {
    item.style.transitionDelay = `${Math.min(i * 70, 240)}ms`;
    io.observe(item);
  });
});
</script>

<template>
  <main>
    <nav class="sticky top-0 z-50 px-4 py-2">
      <div class="mx-auto flex w-fit items-center rounded-full border border-black/10 bg-white/90 p-1 shadow-xs backdrop-blur-sm">
        <NuxtLink to="/" class="flex items-center gap-1 px-4 text-base font-semibold">
          <img src="/logo.svg" alt="Skarp icon" class="size-7 select-none" />
          <span class="hidden sm:inline">Skarp</span>
        </NuxtLink>
        <NuxtLink to="/changelog" class="px-4 py-2 font-medium text-black opacity-70 transition-opacity hover:opacity-100"> Changelog </NuxtLink>
        <NuxtLink to="/" class="px-4 py-2 font-medium text-black opacity-70 transition-opacity hover:opacity-100"> Fiyatlandırma </NuxtLink>
        <NuxtLink to="/login" class="ml-4 flex items-center gap-1 rounded-full bg-blue-500 px-4 py-2 font-medium text-white transition hover:bg-black/90 active:scale-95">
          <span>Giriş Yap</span>
          <UiSystemIcon name="arrow.left" weight="bold" class="size-3 rotate-180" />
        </NuxtLink>
      </div>
    </nav>

    <section class="w-screen max-w-full px-4">
      <header class="landing-reveal mx-auto my-24 flex max-w-xl flex-col items-center text-center text-balance">
        <h2 class="mb-5 text-6xl font-medium tracking-tighter text-black">
          <span class="leading-20">Ekip operasyonlarında</span><br />
          <span>yeni ve sade yaklaşım</span>
        </h2>

        <p class="text-2xl tracking-tight text-black/75">Tüm iş akışlarını tek merkezden yönetin. Gereksiz karmaşayı ortadan kaldırın.</p>
        <a
          :href="download.href"
          target="_blank"
          rel="noopener noreferrer"
          class="mt-6 inline-flex items-center justify-center gap-3 rounded-full bg-blue-500 px-5 py-2.5 text-base font-semibold text-white shadow transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-black/90 active:scale-95">
          <img v-if="download.icon" :src="download.icon" :alt="download.label" aria-hidden="true" class="size-5" />
          <span>{{ download.label }}</span>
        </a>

        <p class="mt-2 text-black/50">14 gün ücretsiz</p>
      </header>

      <div class="landing-reveal mx-auto xl:w-6xl">
        <div class="shadow-card overflow-hidden rounded-2xl">
          <img src="/skarp-screen.png" alt="Skarp uygulama arayuzu" class="block h-auto w-full" />
        </div>
      </div>
    </section>
    <section class="w-screen max-w-full px-4">
      <div class="relative mx-auto my-24 max-w-245 text-center">
        <div class="landing-reveal mx-auto max-w-full sm:max-w-135">
          <h3 class="mb-4 px-4 text-6xl leading-20 font-medium tracking-tight text-black">Tek Merkez</h3>
          <p class="text-2xl tracking-tight text-black/75">Süreçleri kaybetmeden yönetin. Tüm iş akışları her zaman düzenli ve erişilebilir.</p>
          <a
            :href="download.href"
            target="_blank"
            rel="noopener noreferrer"
            class="mt-6 inline-flex items-center justify-center gap-3 rounded-full bg-blue-500 px-5 py-2.5 text-base font-semibold text-white shadow transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-black/90 active:scale-95">
            <img v-if="download.icon" :src="download.icon" :alt="download.label" aria-hidden="true" class="size-5" />
            <span>{{ download.label }}</span>
          </a>

          <p class="mt-2 text-black/50">14 gün ücretsiz</p>
        </div>
      </div>
      <div class="landing-reveal relative mx-auto my-36 flex h-175 w-full items-center justify-center xl:w-295">
        <img src="/skarp-screen2-1.png" class="shadow-card absolute top-1/2 left-0 h-[90%] w-96 -translate-y-1/2 rounded-4xl bg-[#f7f1ea] object-cover" />
        <img src="/skarp-screen2-2.png" class="shadow-card absolute top-1/2 right-0 h-[90%] w-96 -translate-y-1/2 rounded-4xl bg-[#f7f1ea] object-cover" />
        <img src="/skarp-screen2.png" alt="Skarp uygulama ekranı" class="shadow-card relative z-10 w-full max-w-119 rounded-4xl" />
      </div>
    </section>
    <section class="w-screen max-w-full px-4">
      <div class="landing-reveal mx-auto max-w-135 text-center">
        <h3 class="mb-4 text-6xl leading-20 font-medium tracking-tight text-black">Akıllı</h3>
        <p class="text-2xl tracking-tight text-black/75">Yapay zeka destekli iş akışlarıyla süreçleri hızlandırın. Daha az manuel iş, daha net sonuçlar.</p>
        <a
          :href="download.href"
          target="_blank"
          rel="noopener noreferrer"
          class="mt-6 inline-flex items-center justify-center gap-3 rounded-full bg-blue-500 px-5 py-2.5 text-base font-semibold text-white shadow transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-black/90 active:scale-95">
          <img v-if="download.icon" :src="download.icon" :alt="download.label" aria-hidden="true" class="size-5" />
          <span>{{ download.label }}</span>
        </a>
        <p class="mt-2 text-black/50">14 gün ücretsiz</p>
      </div>
      <div class="landing-reveal relative mx-auto max-w-6xl">
        <div class="relative h-120">
          <div class="absolute inset-0">
            <img src="/skarp-screen3.png" alt="Skarp uygulama arayüzü" class="h-full w-full rounded-4xl object-cover opacity-70 shadow-xl" />
            <div class="to-desert-storm-50 absolute inset-0 bg-linear-to-t"></div>
          </div>
          <div class="relative z-10 flex h-full items-end justify-center pb-10">
            <img src="/skarp-screen3-1.png" alt="" class="shadow-card w-60 rounded-xl object-cover outline outline-[#99d4c2]" />
          </div>
        </div>
      </div>
    </section>

    <section class="px-4">
      <footer class="landing-reveal mx-auto my-24 flex max-w-2xl flex-col items-center text-center sm:my-32">
        <img src="/logo.svg" alt="Skarp icon" class="size-15 select-none sm:size-20" />

        <h2 class="my-4 text-6xl font-medium tracking-tight text-black">
          <span>Süreçleri sadeleştirin,</span><br />
          <span>daha hızlı ilerleyin</span>
        </h2>

        <div class="mt-4 flex items-center gap-4">
          <NuxtLink
            to="/login"
            class="inline-flex items-center justify-center gap-3 rounded-full bg-blue-500 px-5 py-2.5 text-base font-semibold text-white shadow transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-black/90 active:scale-95">
            <span>Giriş Yap</span>
            <UiSystemIcon name="arrow.left" weight="bold" class="size-3.5 rotate-180" />
          </NuxtLink>
        </div>

        <div class="mt-6 text-black/60">
          <div class="flex items-center justify-center gap-2">
            <NuxtLink class="hover:underline" href="#" target="_blank" rel="noreferrer">Instagram</NuxtLink>
            •
            <NuxtLink class="hover:underline" href="#" target="_blank" rel="noreferrer">LinkedIn</NuxtLink>
          </div>

          <div class="mt-2 mb-2 flex items-center justify-center gap-2">
            <NuxtLink class="hover:underline" href="#">Terms of service</NuxtLink>
            •
            <NuxtLink class="hover:underline" href="#">Privacy Policy</NuxtLink>
          </div>
          <NuxtLink href="https://quran.com/ali-imran/139" target="_blank" rel="noopener noreferrer" class="hover:underline">
            Eğer gerçekten inanmışsanız en üstün olan sizsiniz 3:139
          </NuxtLink>
        </div>
      </footer>
    </section>
  </main>
</template>
