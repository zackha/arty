<script setup lang="ts">
useSeoMeta({
  title: "Sık Sorulan Sorular | Arty",
  description: "Arty nedir, talep yönetimi nasıl çalışır, mesajlaşma ve yapay zeka ne sunar? Arty hakkında merak edilenlerin kısa yanıtları.",
});

const GROUPS = [
  {
    id: "urun",
    label: "Ürün",
    questions: [
      {
        question: "Arty nedir?",
        answer:
          "Arty, şirket içi ekiplerin iş takibini, mesajlaşmasını, görüşmelerini ve kişisel notlarını tek çalışma alanında yönettiği bir iş platformudur. Amaç; işin kaydı, konuşması ve takibi aynı yerde ilerlediğinde oluşan doğal düzeni yazılıma taşımaktır.",
      },
      {
        question: "Kimler için uygundur?",
        answer:
          "Birden fazla kişinin aynı iş akışı üzerinde çalıştığı her ekip için uygundur. Operasyon, destek, proje yönetimi ve koordinasyon gerektiren yapılarda özellikle güçlüdür. Ekip büyüdükçe görünürlük ihtiyacı da artar; Arty bu büyümeyi daha zor değil, daha yönetilebilir kılar.",
      },
      {
        question: "Talep yönetimi nasıl çalışır?",
        answer:
          "Her iş bir kayıt olarak açılır: sorumlu atanır, öncelik belirlenir, durum güncellenir, geçmiş korunur. Kim ne yapıyor, hangi iş hangi aşamada, ne zaman bitti; bunlar ayrı bir araç gerektirmez.",
      },
      {
        question: "Mesajlaşma, harici uygulamalardan farkı ne?",
        answer:
          "Harici mesajlaşma araçlarında konuşmalar süreçten kopar. Arty’de iletişim, iş bağlamının içinde ilerler. Birebir veya grup olarak yazışılır; birebir görüntülü görüşme ve ekran paylaşımı da aynı penceredir. Ne kararlaştırıldığı, hangi işle ilişkili olduğu aynı alanda kalır.",
      },
      {
        question: "Notlar alanı ne işe yarar?",
        answer:
          "Kullanıcının kendi çalışma düzenini destekleyen kişisel bir alandır. Hatırlatmalar, taslaklar, kısa notlar burada tutulur. Ekip işleri ve bireysel düzen ayrı uygulamalara dağılmaz.",
      },
      {
        question: "Bildirimler nasıl çalışır?",
        answer:
          "Size atanan veya sizi etiketleyen talepler, durum değişiklikleri ve yeni yorumlar e-posta ile ulaşır. Masaüstü uygulaması pencere kapalıyken de bildirim gösterir, aramaları ve mesajları kaçırmazsınız. Hangi e-postaları alacağınızı ayarlardan seçersiniz.",
      },
    ],
  },
  {
    id: "ekip",
    label: "Ekip ve yapay zeka",
    questions: [
      {
        question: "Organizasyon ve ekip yapısı destekleniyor mu?",
        answer:
          "Evet. Arty organizasyon bazlı çalışır. Kullanıcılar bağlı oldukları yapı içinde ilerler; iş akışları, sorumluluklar ve yetkiler bu yapı üzerinden organize edilir. Yöneticiler hangi işin kimin üzerinde olduğunu, hangi sürecin nerede durduğunu net biçimde görür.",
      },
      {
        question: "Yapay zeka ürün içinde ne sunuyor?",
        answer:
          "Yapay zeka açık talepleri okur; Günlük özet bugün sizden ne beklendiğini, kimde ne takıldığını ve hangi ödemenin yaklaştığını gösterir. Metin yazarken de düzeltme, özetleme ve düzenlemede yardım eder. Sizin yerinize karar vermez, onayınız olmadan işlem yapmaz. İleride süreç analizi ve karar destek katmanları da eklenecek.",
      },
    ],
  },
  {
    id: "yon",
    label: "Yön",
    questions: [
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
      {
        question: "Vizyon",
        answer:
          "Ekiplerin iş takibini, iletişimini ve operasyonel düzenini tek bir çalışma alanında yönettiği, bilginin dağılmadığı, sorumluluğun görünür olduğu şirketler inşa etmek.",
      },
      {
        question: "Misyon",
        answer:
          "Kurumların günlük operasyonunu daha yönetilebilir kılmak. Bunun için iş takibini, ekip içi iletişimi ve notları tek üründe birleştirip araç karmaşasını ortadan kaldırmak.",
      },
    ],
  },
];

// Vizyon and Misyon are statements, not questions
useFaqStructuredData(GROUPS.flatMap((group) => group.questions).filter((item) => item.question.endsWith("?")));
</script>

<template>
  <LandingDoc label="Şirket" first="Sık sorulan" second="sorular" :index="GROUPS">
    <template #lead>Arty’nin amacı, kullanım yaklaşımı ve ürün yönü hakkında temel bilgiler.</template>
    <template #aside>
      <p class="mt-[round(1.75rem,2px)] text-[0.9375rem] leading-[round(1.375rem,2px)] tracking-[-0.008em] text-black/62">
        Aradığınızı bulamadıysanız bize yazın:<br />
        <a href="mailto:destek@arty.so" class="landing-link">destek@arty.so</a>
      </p>
    </template>
    <div class="landing-entries">
      <LandingDocSection v-for="(group, g) in GROUPS" :id="group.id" :key="group.id" :title="group.label">
        <div class="shadow-rule-bottom mt-[round(1rem,2px)]">
          <LandingFaqItem v-for="(item, i) in group.questions" :key="item.question" :question="item.question" :answer="item.answer" :open="g === 0 && i === 0" />
        </div>
      </LandingDocSection>
    </div>
  </LandingDoc>
</template>
