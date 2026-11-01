<script setup lang="ts">
const FAQ = [
  {
    q: "Kimler için uygun?",
    a: "Birden fazla kişinin aynı iş akışı üzerinde çalıştığı her ekip için. Operasyon, destek, proje yönetimi ve koordinasyon gerektiren yapılarda özellikle güçlüdür.",
  },
  {
    q: "WhatsApp ve mailden farkı ne?",
    a: "Harici araçlarda konuşmalar süreçten kopar. Arty’de iletişim işin içinde ilerler: ne kararlaştırıldığı ve hangi işle ilgili olduğu aynı yerde kalır.",
  },
  { q: "Yapay zeka ne yapıyor?", a: "Talepleri okur, özetler ve metin düzenlemeye yardım eder. Sizin yerinize karar vermez ve onayınız olmadan işlem yapmaz." },
  { q: "Ücretsiz deneyebilir miyim?", a: "Evet. İlk 14 gün ücretsizdir. Satın almadan önce sorularınız için destek@arty.so adresine yazabilirsiniz." },
  {
    q: "Kullanıcı sayısını sonradan artırabilir miyim?",
    a: "Evet. Yeni kullanıcı eklediğinizde, dönem sonuna kadar kalan günler orantılı olarak hesaplanır ve bir sonraki faturanıza yansıtılır.",
  },
  { q: "Ödeme nasıl alınıyor?", a: "Aylık planda her ay, yıllık planda dönem başında tek seferde alınır. Ödemeler kartınızdan otomatik tahsil edilir." },
  {
    q: "İptal edersem ne olur?",
    a: "Erişiminiz dönem sonuna kadar devam eder, kalan süre için iade yapılmaz. Dönem bitince hesabınız ve verileriniz dondurulur, ek ücret alınmaz.",
  },
];
</script>

<template>
  <LandingSection id="sss">
    <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] max-lg:grid-cols-1 max-lg:gap-[round(2rem,2px)]">
      <div>
        <h2 class="landing-title">Sık sorulanlar<span class="landing-stop">.</span></h2>
        <p class="landing-lead mt-[round(1rem,2px)] pr-8">
          Aradığınızı bulamadıysanız bize yazın:
          <a href="mailto:destek@arty.so" class="landing-link">destek@arty.so</a>
        </p>
      </div>
      <div class="shadow-rule-bottom">
        <!-- One answer open at a time -->
        <details v-for="(item, i) in FAQ" :key="item.q" name="faq" :open="i === 0" class="group shadow-rule-top">
          <summary
            class="flex min-h-[round(4rem,2px)] cursor-pointer list-none items-center justify-between gap-4 text-[1.125rem] leading-[round(1.5rem,2px)] tracking-[-0.012em] focus-visible:-outline-offset-2 max-lg:min-h-0 max-lg:py-[round(1rem,2px)] [&::-webkit-details-marker]:hidden">
            {{ item.q }}
            <UiSystemIcon
              name="plus"
              weight="medium"
              class="size-[round(1rem,2px)] text-black/55 transition-[rotate] duration-200 group-open:rotate-45 motion-reduce:transition-none" />
          </summary>
          <p class="pr-12 pb-[round(1.5rem,2px)] text-[0.9375rem] leading-[round(1.5rem,2px)] tracking-[-0.008em] text-pretty text-black/65 max-lg:pr-0">{{ item.a }}</p>
        </details>
      </div>
    </div>
  </LandingSection>
</template>
