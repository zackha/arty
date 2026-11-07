<script setup lang="ts">
useSeoMeta({
  title: "Talep Yönetimi ve Talep Takibi | Arty",
  description: "Arty’de her iş bir talep olarak açılır: tek sorumlu, net durum, kayıtlı onay. Satın alma, ödeme ve bilgi işlem talepleri tek yerde. 14 gün ücretsiz.",
});

// Each section's anchor and title, in the order the index lists them
const SECTIONS = {
  nedir: "Talep yönetimi nedir",
  durumlar: "Bir talebin dört durumu",
  konusma: "Konuşma ve kayıt",
  liste: "Talep listesi",
  acmak: "Talep açmak",
  sss: "Sık sorulanlar",
};
const INDEX = Object.entries(SECTIONS).map(([id, label]) => ({ id, label }));
const STATUSES = Object.keys(TICKET_STATUS_LABELS) as TicketStatus[];

// The demo window opens on its tickets here, whatever the home page's showcase last showed
const { state } = useLandingDemo();
state.pane = "tickets";
state.sheet = false;

// The first section and the first question say the same thing
const DEFINITION =
  "Talep yönetimi, ekip içindeki iş isteklerinin (satın alma onayı, ödeme, bilgi işlem desteği gibi) kayda alınıp bir sorumluya atanması, durumunun izlenmesi ve sonucunun onaylanmasıdır. Amaç, hiçbir isteğin mail zincirinde ya da mesaj grubunda kaybolmaması ve her işin kimde olduğunun görünmesidir.";
const FAQ = [
  { question: "Talep yönetimi nedir?", answer: DEFINITION },
  {
    question: "Talebi kim kapatır?",
    answer:
      "Talebi açan kişi. Sorumlu işi bitirince talebi Tamamlandı olarak işaretler, açan kişi onaylayıp kapatır ya da geri açar. Talebi açan kişi organizasyondan ayrıldıysa kapatma yetkisi sorumluya geçer.",
  },
  {
    question: "Bir talebin birden fazla sorumlusu olabilir mi?",
    answer: "Hayır, her talebin tek sorumlusu olur; böylece işin kimde olduğu tartışılmaz. Başka birinin görüşü gerekiyorsa yorumda @ ile anılır ya da talep ona atanır.",
  },
  {
    question: "E-postayla talep açılabilir mi?",
    answer: "Evet. Yöneticiniz Arty’nin e-posta adresini açtığında, bu adrese iletilen e-postalar talebe dönüşür. E-postanın konusu talebin başlığı, içeriği açıklaması olur.",
  },
  {
    question: "Yöneticiler ekiplerinin taleplerini görebilir mi?",
    answer: "Evet. Bir ekibin yöneticisi, o ekipteki kişilerin açtığı ve onlara atanan talepleri Ekibim başlığı altında görür.",
  },
  {
    question: "Fiyatı nedir?",
    answer: `Kullanıcı başına aylık ${formatUsd(PLAN_PRICE.yearly)} (yıllık ödemede) ya da ${formatUsd(PLAN_PRICE.monthly)} (aylık ödemede), KDV dahil. Arty 14 gün ücretsiz denenir.`,
  },
];
useFaqStructuredData(FAQ);
</script>

<template>
  <LandingDoc label="Ürün" first="Talep" second="yönetimi" :index="INDEX">
    <template #lead>Arty’de ekip içindeki her iş bir talep olarak açılır: tek bir sorumlusu, durumu ve önceliği olur. İş bitince talebi açan kişi onaylayıp kapatır.</template>
    <template #aside>
      <LandingDownload align="start" class="mt-[round(2rem,2px)]" />
    </template>
    <div class="landing-entries">
      <LandingDocSection id="nedir" :title="SECTIONS.nedir">
        <p class="landing-body mt-[round(1rem,2px)]">{{ DEFINITION }}</p>
        <!-- One measure for the grid's squares and the window's margin, as in the showcase -->
        <div class="landing-panel landing-grid mt-[round(1.5rem,2px)] p-(--g) [--g:round(1.5rem,1px)]"><LandingDemoFrame /></div>
      </LandingDocSection>

      <LandingDocSection id="durumlar" :title="SECTIONS.durumlar">
        <div class="mt-[round(1rem,2px)] flex flex-wrap gap-2">
          <TicketsDetailsStatus v-for="status in STATUSES" :key="status" :ticket="{ status }" class="pl-0!" />
        </div>
        <p class="landing-body mt-[round(1rem,2px)]">
          Talep açılınca tek bir kişiye atanır; sorumluya e-posta ve masaüstü bildirimi gider. Sorumlu “Çalışmaya Başla” dediğinde talep İşleniyor’a geçer, iş bitince Tamamlandı
          olarak işaretler. Talep bu noktada açan kişinin listesinde Onay Bekliyor başlığına düşer; o da “Onayla ve Kapat” der ya da talebi geri açar.
        </p>
        <p class="landing-body mt-[round(1rem,2px)]">
          Yorumda işin başladığı ya da bittiği yazıyorsa Arty durumu kendisi ilerletebilir; zaman çizelgesinde bunu Arty’nin yaptığı yazar. Talebi kapatmak her zaman talebi açanın
          kararıdır.
        </p>
      </LandingDocSection>

      <LandingDocSection id="konusma" :title="SECTIONS.konusma">
        <p class="landing-body mt-[round(1rem,2px)]">
          Yorumlar, dosyalar ve kararlar talebin altında birikir. @ ile andığınız kişiye bildirim gider, her yorumun yanında kaç kişinin okuduğu yazar, değişen açıklama ya da
          yorumun eski hâli saklanır.
        </p>
        <div class="landing-panel bg-desert-storm-100 mt-[round(1.5rem,2px)] py-[round(2.5rem,2px)] max-lg:py-[round(1.5rem,2px)]"><LandingStory status="resolved" /></div>
      </LandingDocSection>

      <LandingDocSection id="liste" :title="SECTIONS.liste">
        <p class="landing-body mt-[round(1rem,2px)]">
          Liste kişiye göre gruplanır: Onay Bekliyor, İşlem Bekliyor, Üzerinde Çalıştıklarım, Benim Taleplerim ve yöneticiler için Ekibim. Arama, #numara ile gitme, durum, öncelik,
          sorumlu, oluşturan ve takım filtreleri ile Okunmamış görünümü vardır.
        </p>
      </LandingDocSection>

      <LandingDocSection id="acmak" :title="SECTIONS.acmak">
        <ul class="landing-body mt-[round(1rem,2px)]">
          <li>Masaüstünde, hangi uygulamada olursanız olun: Mac’te {{ QUICK_TICKET_SHORTCUT.mac }}, Windows’ta {{ QUICK_TICKET_SHORTCUT.win }}.</li>
          <li>Arty’nin e-posta adresine iletilen e-postalardan; konusu başlık olur.</li>
          <li>Uygulamada ya da tarayıcıda; başlığı Arty yazar.</li>
        </ul>
      </LandingDocSection>

      <LandingDocSection id="sss" :title="SECTIONS.sss">
        <div class="shadow-rule-bottom mt-[round(1rem,2px)]">
          <LandingFaqItem v-for="item in FAQ" :key="item.question" :question="item.question" :answer="item.answer" />
        </div>
      </LandingDocSection>
    </div>
  </LandingDoc>
</template>
