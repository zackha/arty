<script setup lang="ts">
useSeoMeta({ title: "Arty - Fiyatlandırma" });

const billing = ref<"monthly" | "annual">("annual");

const pro = computed(
  () =>
    ({
      annual: { price: 6.9, min: 5 * 6.9 },
      monthly: { price: 8.9, min: 5 * 8.9 },
    })[billing.value],
);

const proFeatures = ["Talep ve iş takibi", "Ekip içi mesajlaşma", "Kişisel not alanı", "E-posta bildirimleri", "Windows masaüstü uygulaması", "Mac masaüstü uygulaması"];

const enterpriseFeatures = [
  "Pro'daki her şey",
  "Atanmış hesap yöneticisi",
  "Kurulum ve veri geçiş yardımı",
  "Öncelikli teknik destek",
  "Yazılı SLA garantisi",
  "Gelişmiş operasyon raporları",
  "SSO ve SAML desteği",
  "Özelleştirilebilir veri saklama",
];

const faqs = [
  {
    question: "Ücretsiz deneme sunuluyor mu?",
    answer: "Şu an için ücretsiz deneme sunulmamaktadır. Satın alma öncesi sorularınız için bizimle iletişime geçebilirsiniz.",
  },
  {
    question: "Kullanıcı sayısını sonradan artırabilir miyim?",
    answer: "Evet. Yeni kullanıcı eklediğinizde, ekleme tarihinden dönem sonuna kadar kalan günler orantılı olarak hesaplanır ve bir sonraki faturanıza yansıtılır.",
  },
  {
    question: "Yıllık plandan aylık plana geçebilir miyim?",
    answer: "Plan değişikliği mevcut dönem sona erdiğinde geçerli olur. Dönem içinde yapılan geçiş talepleri bir sonraki yenileme tarihinden itibaren uygulanır.",
  },
  {
    question: "Faturalama nasıl işliyor?",
    answer: "Aylık planda her ay, yıllık planda yılın başında tek seferlik ödeme alınır. Tüm ödemeler kart üzerinden otomatik tahsil edilir.",
  },
  {
    question: "İptal ettiğimde ne olur?",
    answer: "İptal ettiğinizde mevcut dönem sonuna kadar erişiminiz devam eder. Dönem bitiminde hesabınız ve verileriniz dondurulur, ek ücret alınmaz.",
  },
  {
    question: "Enterprise plan için nasıl teklif alabilirim?",
    answer:
      '<a href="mailto:destek@arty.so" class="underline underline-offset-2 hover:text-black transition-colors">destek@arty.so</a> adresine ekip büyüklüğünüzü ve ihtiyaçlarınızı belirterek yazabilirsiniz. En geç 1 iş günü içinde size dönüş yaparız.',
  },
];
</script>

<template>
  <main class="mx-auto max-w-3xl px-6 py-16">
    <header class="mb-10" data-reveal>
      <NuxtLink to="/" class="text-black/50 hover:text-black">Ana sayfa</NuxtLink>
      <h1 class="mt-3 text-2xl font-bold">Fiyatlandırma</h1>
      <p class="mt-1 text-black/45">Ekip büyüklüğünüze göre ölçeklenir. Gizli ücret yok.</p>
    </header>

    <!-- Billing toggle -->
    <div class="mb-6" data-reveal>
      <div class="inline-flex rounded-full border border-black/10 p-1">
        <button
          :class="billing === 'annual' ? 'bg-black text-white' : 'text-black/50 hover:text-black'"
          class="rounded-full px-4 py-1.5 text-sm font-medium transition-all"
          @click="billing = 'annual'">
          Yıllık
          <span :class="billing === 'annual' ? 'bg-white/15 text-white' : 'bg-black/6 text-black/45'" class="ml-1.5 rounded-full px-2 py-0.5 text-xs transition-colors">
            2 ay ücretsiz
          </span>
        </button>
        <button
          :class="billing === 'monthly' ? 'bg-black text-white' : 'text-black/50 hover:text-black'"
          class="rounded-full px-4 py-1.5 text-sm font-medium transition-all"
          @click="billing = 'monthly'">
          Aylık
        </button>
      </div>
    </div>

    <!-- Plans -->
    <section class="grid grid-cols-1 gap-4 sm:grid-cols-2" data-reveal>
      <!-- Pro -->
      <div class="flex flex-col rounded-xl border border-black/10 p-6">
        <span class="text-sm font-semibold">Pro</span>
        <p class="mt-1 text-xs text-black/40">Günlük operasyonu düzenlemek için gereken her şey.</p>

        <p class="mt-4 text-3xl font-bold tracking-tight">
          ${{ pro.price.toFixed(2) }}
          <span class="text-sm font-normal text-black/40">/kullanıcı/ay</span>
        </p>
        <p class="mt-1 text-xs text-black/40">Min. ${{ pro.min.toFixed(2) }}/ay · 5 kullanıcı</p>

        <hr class="my-5 border-black/8" />

        <ul class="flex-1 space-y-2.5">
          <li v-for="f in proFeatures" :key="f" class="flex items-center gap-2.5 text-sm text-black/65">
            <svg class="size-3.5 shrink-0 text-black/35" viewBox="0 0 16 16" fill="none">
              <path d="M3 8l3.5 3.5L13 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            {{ f }}
          </li>
        </ul>

        <a
          href="/login"
          class="mt-6 flex w-full items-center justify-center gap-1.5 rounded-lg bg-black py-2.5 text-sm font-medium text-white transition duration-150 hover:bg-black/80 active:scale-[0.98]">
          Başlayın
          <svg class="size-3.5" viewBox="0 0 16 16" fill="none">
            <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </a>
      </div>

      <!-- Enterprise -->
      <div class="flex flex-col rounded-xl border border-black/10 p-6">
        <span class="text-sm font-semibold">Enterprise</span>
        <p class="mt-1 text-xs text-black/40">Büyük ekipler ve kurumsal gereksinimler için.</p>

        <p class="mt-4 text-3xl font-bold tracking-tight">Özel fiyat</p>
        <p class="mt-1 text-xs text-black/40">Ekip yapınıza ve ihtiyaçlarınıza göre belirlenir</p>

        <hr class="my-5 border-black/8" />

        <ul class="flex-1 space-y-2.5">
          <li v-for="f in enterpriseFeatures" :key="f" class="flex items-center gap-2.5 text-sm text-black/65">
            <svg class="size-3.5 shrink-0 text-black/35" viewBox="0 0 16 16" fill="none">
              <path d="M3 8l3.5 3.5L13 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            {{ f }}
          </li>
        </ul>

        <a
          href="mailto:destek@arty.so"
          class="mt-6 flex w-full items-center justify-center gap-1.5 rounded-lg border border-black/15 py-2.5 text-sm font-medium text-black/60 transition duration-150 hover:border-black/30 hover:text-black active:scale-[0.98]">
          Teklif alın
          <svg class="size-3.5" viewBox="0 0 16 16" fill="none">
            <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </a>
      </div>
    </section>

    <!-- FAQ -->
    <section class="mt-16 space-y-10" data-reveal>
      <h2 class="font-semibold">Sık sorulan sorular</h2>
      <div class="space-y-10">
        <article v-for="item in faqs" :key="item.question">
          <h3 class="font-semibold">{{ item.question }}</h3>
          <p class="mt-3 text-black/65" v-html="item.answer" />
        </article>
      </div>
    </section>
  </main>
</template>
