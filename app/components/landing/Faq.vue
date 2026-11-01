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
  <LandingSection>
    <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] max-lg:grid-cols-1 max-lg:gap-[round(2rem,2px)]">
      <div>
        <h2 class="landing-title">Sık sorulanlar<span class="landing-stop">.</span></h2>
        <p class="landing-lead mt-[round(1rem,2px)] pr-8">
          Aradığınızı bulamadıysanız bize yazın:
          <a href="mailto:destek@arty.so" class="landing-link">destek@arty.so</a>
        </p>
      </div>
      <div class="shadow-rule-bottom">
        <LandingFaqItem v-for="(item, i) in FAQ" :key="item.q" :question="item.q" :answer="item.a" :open="i === 0" />
      </div>
    </div>
  </LandingSection>
</template>
