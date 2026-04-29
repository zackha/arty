<script setup lang="ts">
useSeoMeta({ title: "Arty - Sık Sorulan Sorular" });

const highlights = [
  {
    title: "Vizyon",
    body: "Ekiplerin iş takibini, iletişimini ve operasyonel düzenini tek bir çalışma alanında yönettiği, bilginin dağılmadığı, sorumluluğun görünür olduğu şirketler inşa etmek.",
  },
  {
    title: "Misyon",
    body: "Kurumların günlük operasyonunu daha yönetilebilir kılmak. Bunun için iş takibini, ekip içi iletişimi ve notları tek üründe birleştirip araç karmaşasını ortadan kaldırmak.",
  },
];

const faqs = [
  {
    question: "Arty nedir?",
    answer:
      "Arty, şirket içi ekiplerin iş takibini, mesajlaşmasını ve kişisel notlarını tek çalışma alanında yönettiği bir iş platformudur. Amaç; işin kaydı, konuşması ve takibi aynı yerde ilerlediğinde oluşan doğal düzeni yazılıma taşımaktır.",
  },
  {
    question: "Kimler için uygundur?",
    answer:
      "Birden fazla kişinin aynı iş akışı üzerinde çalıştığı her ekip için uygundur. Operasyon, destek, proje yönetimi ve koordinasyon gerektiren yapılarda özellikle güçlüdür. Ekip büyüdükçe görünürlük ihtiyacı da artar; Arty bu büyümeyi daha zor değil, daha yönetilebilir kılar.",
  },
  {
    question: "Talep yönetimi nasıl çalışır?",
    answer:
      "Her iş bir kayıt olarak açılır: sorumlu atanır, öncelik belirlenir, durum güncellenir, geçmiş korunur. Kim ne yapıyor, hangi iş hangi aşamada, ne zaman bitti — bunlar ayrı bir araç gerektirmez.",
  },
  {
    question: "Mesajlaşma, harici uygulamalardan farkı ne?",
    answer:
      "Harici mesajlaşma araçlarında konuşmalar süreçten kopar. Arty'de iletişim, iş bağlamının içinde ilerler. Birebir veya grup yapısında konuşulabilir; ne kararlaştırıldığı, hangi işle ilişkili olduğu aynı alanda kalır.",
  },
  {
    question: "Notlar alanı ne işe yarar?",
    answer:
      "Kullanıcının kendi çalışma düzenini destekleyen kişisel bir alandır. Hatırlatmalar, taslaklar, kısa notlar burada tutulur. Ekip işleri ve bireysel düzen ayrı uygulamalara dağılmaz.",
  },
  {
    question: "Bildirimler nasıl çalışır?",
    answer:
      "Yeni iş oluşturulması, durum değişikliği, yorum eklenmesi veya sorumluluk aktarımı gibi hareketler e-posta bildirimi olarak iletilir. Önemli bir gelişme uygulama dışındayken de gözden kaçmaz.",
  },
  {
    question: "Organizasyon ve ekip yapısı destekleniyor mu?",
    answer:
      "Evet. Arty organizasyon bazlı çalışır. Kullanıcılar bağlı oldukları yapı içinde ilerler; iş akışları, sorumluluklar ve yetkiler bu yapı üzerinden organize edilir. Yöneticiler hangi işin kimin üzerinde olduğunu, hangi sürecin nerede durduğunu net biçimde görür.",
  },
  {
    question: "Yapay zeka ürün içinde ne sunuyor?",
    answer:
      "Yapay zeka, iş özetleme ve içerik düzenleme gibi tekrar eden görevleri üstlenir. Uzun bir talebi okumak yerine özete ulaşmak, notu hızlıca düzenlemek — bunlar yapay zekayla çalışır. İleride süreç analizi ve karar destek katmanları da eklenecek.",
  },
  {
    question: "Yol haritasında neler var?",
    answer:
      "Raporlama, takvim ve termin takibi, gelişmiş süreç analizi ve yapay zeka destekli içgörüler öncelikli hedefler arasında. Bugünkü odak günlük operasyonu sadeleştirmek; ilerleyen dönemde yöneticiler için daha güçlü bir görünürlük ve karar destek katmanı geliyor.",
  },
  {
    question: "Neden tek araç felsefesini benimsiyorsunuz?",
    answer:
      "Şirketlerde verimliliği düşüren asıl neden araç sayısı değil, bilginin araçlar arasında dağılmasıdır. Takip ayrı yerde, konuşma ayrı yerde, not ayrı yerde olduğunda ekipler sürekli bağlam kaybıyla boğuşur. Arty bu kopukluğu kapatmak için var.",
  },
];
</script>

<template>
  <main class="mx-auto max-w-3xl px-6 py-16">
    <header class="mb-10" data-reveal>
      <NuxtLink to="/" class="text-black/50 hover:text-black">Ana sayfa</NuxtLink>
      <h1 class="mt-3 text-2xl font-bold">Sık Sorulan Sorular</h1>
      <p class="mt-1 text-black/45">Arty'nin amacı, kullanım yaklaşımı ve ürün yönü hakkında temel bilgiler</p>
    </header>

    <section class="mb-12 space-y-8">
      <article v-for="item in highlights" :key="item.title" data-reveal>
        <h2 class="font-semibold">{{ item.title }}</h2>
        <p class="mt-3 text-black/65">{{ item.body }}</p>
      </article>
    </section>

    <section class="space-y-10">
      <article v-for="item in faqs" :key="item.question" data-reveal>
        <h2 class="font-semibold">{{ item.question }}</h2>
        <p class="mt-3 text-black/65">{{ item.answer }}</p>
      </article>
    </section>
  </main>
</template>
