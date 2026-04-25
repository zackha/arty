<script setup lang="ts">
useSeoMeta({ title: "Arty - Our Story" });

const people = [
  {
    role: "CEO - Founder",
    name: "Recep Ay",
    href: "https://tr.linkedin.com/in/recep-ay-03b045309",
    image: "/recep.png",
    linkLabel: "LinkedIn",
    linkType: "linkedin",
  },
  {
    role: "COO - Co-Founder",
    name: "Sefa Bulak",
    href: "https://github.com/zackha",
    image: "/sefa.png",
    linkLabel: "GitHub",
    linkType: "github",
  },
];

const sections = [
  {
    title: "Markanın Doğuşu",
    body: [
      "Arty, büyüyen ekiplerin daha net, daha düzenli ve daha yönetilebilir çalışması gerektiğine duyulan güçlü bir inançla ortaya çıktı.",
      "Bugün birçok şirkette işin kendisi kadar, işin nasıl takip edildiği de belirleyici hale geliyor. Bilgi farklı kanallara dağıldığında, kararlar yavaşlıyor; sorumluluklar görünmez olduğunda, ekiplerin ilerleme gücü azalıyor.",
      "Arty bu ihtiyaca cevap vermek için doğdu.",
    ],
  },
  {
    title: "Deneyimden Gelen Bir Vizyon",
    body: [
      "Arty'nin arkasındaki bakış açısı, yalnızca yazılım geliştirme tecrübesinden değil, gerçek şirket yönetimi deneyiminden besleniyor.",
      "100'den fazla insanın aynı hedef doğrultusunda çalıştığı bir yapıda; iletişimin, takip disiplininin ve süreç görünürlüğünün ne kadar kritik olduğunu yakından biliyoruz.",
      "Bu nedenle Arty, masa başında varsayımlarla tasarlanmış bir ürün değil. Gerçek operasyonların içinden gelen, sahadaki ihtiyacı merkeze alan bir marka yolculuğudur.",
    ],
  },
  {
    title: "Tek Merkez Yaklaşımı",
    body: [
      "Arty'nin temel amacı, şirket içi işleyişi sadeleştirmektir.",
      "İş takibi, ekip içi iletişim, notlar, dosyalar, sorumluluklar ve süreç bilgisi tek bir çalışma alanında birleştiğinde ekipler daha hızlı karar alır, yöneticiler daha net görür ve kurumlar daha kontrollü ilerler.",
      "Bizim için teknoloji, karmaşıklığı artıran bir katman değil; karmaşıklığı azaltan bir sistem olmalıdır.",
    ],
  },
  {
    title: "Fikirden Kurumsal Bir Platforma",
    body: [
      "Arty, bir fikir olarak başladı; ancak hedefi en başından beri daha büyüktü.",
      "Amacımız yalnızca günlük işleri kaydetmek değil, şirketlerin iş akışlarını daha görünür, daha ölçülebilir ve daha sürdürülebilir hale getiren profesyonel bir platform oluşturmaktır.",
      "Bu vizyon, Arty'yi bir araçtan öteye taşır. Arty, büyüyen şirketlerin düzen, hız ve yönetim kabiliyeti kazanması için geliştirilen kurumsal bir iş platformudur.",
    ],
  },
  {
    title: "Bugün ve Sonrası",
    body: [
      "Bugün Arty, gerçek ihtiyaçlardan beslenen ve profesyonel ekiplerin güvenle kullanması için geliştirilen bir markadır.",
      "Önümüzde raporlama, analiz, yapay zeka destekli içgörüler, takvim görünümü ve daha gelişmiş süreç yönetimi katmanları bulunuyor.",
      "Yolculuğumuzun özü ise değişmiyor: şirketlerin daha iyi organize olmasına, ekiplerin daha net çalışmasına ve yöneticilerin daha sağlıklı kararlar almasına katkı sağlayan sade, güçlü ve uzun ömürlü bir ürün inşa etmek.",
    ],
  },
];

const founders = {
  eyebrow: "Kuruculardan",
  title: "Daha sade çalışan şirketler için",
  lead: "Arty'yi, ekiplerin daha net çalışabildiği ve yöneticilerin işleyişi daha sağlıklı görebildiği bir düzen kurmak için geliştiriyoruz.",
  body: [
    "Bir şirket büyürken asıl mesele yalnızca daha fazla insana, daha fazla işe ya da daha fazla hedefe sahip olmak değildir. Asıl mesele; bütün bu büyümeyi düzenli, görünür ve sürdürülebilir şekilde yönetebilmektir.",
    "Biz bu gerçeği, 100'den fazla insanla aynı hedefe yürüyen bir organizasyonun içinde yaşayarak öğrendik. Her ekibin daha net bilgiye, her yöneticinin daha güçlü görünürlüğe, her şirketin ise daha sade bir çalışma sistemine ihtiyacı olduğunu gördük.",
    "Arty bu bakış açısıyla doğdu. Profesyonel ekiplerin günlük operasyonlarını güçlendiren, sade kalırken ölçeklenebilen ve farklı çalışma kültürlerine uyum sağlayabilen bir iş platformu inşa etmek istiyoruz.",
    "Bugün attığımız her adımda hedefimiz aynı: şirketlerin karmaşayı azaltmasına, ekiplerin daha hızlı ilerlemesine ve yöneticilerin daha doğru kararlar almasına yardımcı olan güçlü bir teknoloji markası oluşturmak.",
  ],
  closing:
    "Bu yolculukta bizim için en değerli şey, Arty'nin gerçek şirketlerin gerçek ihtiyaçlarına dokunan bir ürün olarak büyümesi. Bizimle birlikte olduğunuz için teşekkür ederiz.",
  signature: "Recep Ay & Sefa Bulak",
  signatureRole: "Arty Kurucuları",
};
</script>

<template>
  <main class="mx-auto max-w-3xl px-6 py-16">
    <header class="mb-12" data-reveal>
      <NuxtLink to="/" class="text-black/45 transition-colors hover:text-black">Ana sayfa</NuxtLink>
      <p class="mt-8 text-sm font-medium text-black/40">Our Story</p>
      <h1 class="mt-3 max-w-2xl text-3xl leading-tight font-semibold tracking-normal text-black">Arty'nin doğuşunu, vizyonunu ve kurumsal yolculuğunu anlatan hikayemiz</h1>
    </header>

    <section class="divide-y divide-black/8 border-y border-black/8">
      <article v-for="section in sections" :key="section.title" class="py-9" data-reveal>
        <h2 class="text-base font-semibold text-black/90">{{ section.title }}</h2>
        <div class="mt-3 space-y-3 leading-7 text-black/62">
          <p v-for="paragraph in section.body" :key="paragraph">{{ paragraph }}</p>
        </div>
      </article>
    </section>

    <section class="mt-16" data-reveal>
      <p class="text-sm font-medium text-black/40">{{ founders.eyebrow }}</p>
      <h2 class="mt-2 text-xl font-semibold text-black/90">{{ founders.title }}</h2>
      <p class="mt-4 text-lg leading-7 font-medium text-black/80">{{ founders.lead }}</p>
      <div class="mt-5 space-y-3 leading-7 text-black/62">
        <p v-for="paragraph in founders.body" :key="paragraph">{{ paragraph }}</p>
      </div>

      <div class="mt-8 border-l border-black/12 pl-5">
        <p class="leading-7 text-black/72 italic">"{{ founders.closing }}"</p>
        <div class="mt-5">
          <p class="font-semibold text-black">{{ founders.signature }}</p>
          <p class="mt-1 text-sm text-black/45">{{ founders.signatureRole }}</p>
        </div>
      </div>

      <div class="mt-8 flex flex-wrap gap-5">
        <article v-for="person in people" :key="person.role + person.name" class="shadow-card relative h-64 w-64 overflow-hidden rounded-3xl select-none">
          <img :src="person.image" :alt="person.name" class="pointer-events-none h-full w-full object-cover" />
          <div class="story-card__content">
            <div class="story-card__box">
              <div class="flex items-end justify-between gap-3">
                <div class="min-w-0">
                  <p class="block min-w-0 text-lg font-semibold text-white text-shadow-md/5">
                    {{ person.name }}
                  </p>
                  <p class="text-xs font-medium text-white/70">{{ person.role }}</p>
                </div>
                <NuxtLink :to="person.href" target="_blank" rel="noreferrer" class="story-link" :aria-label="person.linkLabel + ' profilini ac'">
                  <svg v-if="person.linkType === 'linkedin'" viewBox="0 0 24 24" aria-hidden="true" class="story-link__icon" fill="currentColor">
                    <path
                      d="M6.94 8.5A1.56 1.56 0 1 1 6.94 5.38a1.56 1.56 0 0 1 0 3.12ZM5.6 18.4h2.67V9.57H5.6V18.4Zm4.34 0h2.66v-4.92c0-1.3.25-2.56 1.86-2.56 1.59 0 1.61 1.49 1.61 2.64v4.84h2.67V13c0-2.64-.57-4.67-3.65-4.67-1.48 0-2.47.81-2.87 1.58h-.04V9.57H9.94c.03.74 0 8.83 0 8.83Z" />
                  </svg>
                  <svg v-else viewBox="0 0 24 24" aria-hidden="true" class="story-link__icon" fill="currentColor">
                    <path
                      d="M12 .5C5.65.5.5 5.7.5 12.1c0 5.12 3.3 9.45 7.9 10.98.58.1.8-.26.8-.57v-2.2c-3.21.71-3.89-1.38-3.89-1.38-.52-1.35-1.28-1.7-1.28-1.7-1.05-.73.08-.72.08-.72 1.16.08 1.77 1.2 1.77 1.2 1.04 1.79 2.72 1.27 3.39.97.1-.76.4-1.27.73-1.56-2.57-.3-5.28-1.3-5.28-5.78 0-1.28.45-2.32 1.19-3.14-.12-.3-.52-1.52.11-3.16 0 0 .98-.32 3.2 1.2a10.95 10.95 0 0 1 5.83 0c2.22-1.52 3.2-1.2 3.2-1.2.63 1.64.23 2.86.11 3.16.74.82 1.19 1.86 1.19 3.14 0 4.49-2.72 5.47-5.31 5.76.42.36.79 1.07.79 2.16v3.2c0 .31.21.68.8.57a11.63 11.63 0 0 0 7.9-10.98C23.5 5.7 18.35.5 12 .5Z" />
                  </svg>
                  <span>{{ person.linkLabel }}</span>
                </NuxtLink>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped>
.story-card__content {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
}

.story-card__box {
  background: rgba(255, 255, 255, 0.12);
  box-shadow:
    inset 0.5px 0.5px 1px 0px rgba(255, 255, 255, 0.14),
    inset -0.5px -0.5px 1px 0px rgba(0, 0, 0, 0.18),
    rgba(0, 0, 0, 0.2) 0px 3px 10px -5px;
  backdrop-filter: blur(18px);
  padding: 1rem 1rem 0.95rem;
  border-radius: 0 0 24px 24px;
}

.story-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.38rem;
  height: 1.8rem;
  padding: 0 0.65rem;
  border-radius: 9999px;
  background: rgb(0 0 0 / 40%);
  color: rgba(255, 255, 255, 0.95);
  font-size: 0.78rem;
  line-height: 1;
  box-shadow:
    inset 0.5px 0.5px 1px 0px rgba(255, 255, 255, 0.14),
    inset -0.5px -0.5px 1px 0px rgba(0, 0, 0, 0.18);
  opacity: 0;
  transform: translateY(4px);
  transition:
    opacity 180ms ease,
    transform 220ms ease,
    background-color 180ms ease;
  pointer-events: none;
}

article:hover .story-link {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
}

.story-link:hover {
  background: rgb(0 0 0 / 60%);
}

.story-link__icon {
  width: 0.82rem;
  height: 0.82rem;
  flex: 0 0 auto;
}
</style>
