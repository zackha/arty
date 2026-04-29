<script setup lang="ts">
useSeoMeta({ title: "Arty - Hikayemiz" });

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
    title: "Başlangıç",
    body: [
      "Arty, bir yazılım fikrinden değil, yönetim deneyiminden doğdu. 100'den fazla kişinin çalıştığı bir organizasyonun içindeydik; işler büyüdükçe takip zorlaşıyor, iletişim dağılıyor, sorumluluklar görünmez hale geliyordu.",
      "Piyasadaki araçlar ya fazla karmaşıktı ya da şirket içi operasyonun gerçek ihtiyacına yanıt vermiyordu. Talep ayrı yerde, mesajlaşma ayrı yerde, not ayrı yerde — ve bu dağınıklığın bedeli her gün ödünüyordu.",
    ],
  },
  {
    title: "Neden Arty",
    body: [
      "Sorunu çözmek için mevcut araçlara adaptasyon değil, sıfırdan bir yaklaşım gerekiyordu. İş takibinin, iletişimin ve kişisel düzenin aynı alanda birlikte çalışması gereken bir platform.",
      "Arty bu ihtiyaçtan doğdu. Masa başında değil, sahada yaşanmış bir sorunun cevabı olarak.",
    ],
  },
  {
    title: "Teknoloji Hakkındaki Görüşümüz",
    body: [
      "Teknolojinin işi kolaylaştırması gerekir, girift hale getirmesi değil. Bir platform ne kadar çok özellik sunarsa o kadar güçlü değildir; kullanıcının neye ihtiyacı olduğunu doğru anlıyor ve onu sürtünmesiz sunabiliyorsa güçlüdür.",
      "Arty'nin tasarım felsefesi bu yargıdan şekilleniyor: sade arayüz, net iş akışı, gereksiz konfigürasyon yok.",
    ],
  },
  {
    title: "Önümüzdeki Yol",
    body: [
      "Bugün Arty; talep yönetimi, mesajlaşma, notlar, bildirimler ve masaüstü uygulama sunuyor. Bunlar temel; üzerine inşa ettiğimiz şey ise daha büyük.",
      "Raporlama, takvim, yapay zeka destekli süreç analizi ve karar destek araçları yol haritamızın öncelikli katmanları. Hedef değişmiyor: şirketlerin büyürken daha düzenli, daha görünür ve daha hızlı çalışmasını sağlamak.",
    ],
  },
];

const founders = {
  eyebrow: "Kuruculardan",
  title: "İşin takibi dağılmasın diye",
  lead: "Arty'yi, ekiplerin daha net çalışabildiği ve yöneticilerin işleyişi daha sağlıklı görebildiği bir düzen kurmak için geliştiriyoruz.",
  body: [
    "Büyüyen bir şirkette en çok zorlayan şey iş yükü değildir — görünürlük kaybıdır. Kimin ne yaptığını bilmemek, hangi işin nerede durduğunu anlamamak, bir konuşmanın neden olduğunu hatırlayamamak. Bunlar küçük görünür ama birikimleri operasyonu felç eder.",
    "Bu deneyimi yaşadık. Arty'yi bu yüzden inşa ediyoruz; çünkü sorunu teorik değil, pratik olarak biliyoruz.",
  ],
  closing:
    "Gerçek şirketlerin gerçek ihtiyaçlarına dokunan bir ürün olarak büyümesini istiyoruz. Bizimle birlikte olduğunuz için teşekkür ederiz.",
  signature: "Recep Ay & Sefa Bulak",
  signatureRole: "Arty Kurucuları",
};
</script>

<template>
  <main class="mx-auto max-w-3xl px-6 py-16">
    <header class="mb-10" data-reveal>
      <NuxtLink to="/" class="text-black/50 hover:text-black">Ana sayfa</NuxtLink>
      <h1 class="mt-3 text-2xl font-bold">Hikayemiz</h1>
      <p class="mt-1 text-black/45">Arty'nin doğuşu, vizyonu ve kurumsal yolculuğu</p>
    </header>

    <div class="space-y-10">
      <article v-for="section in sections" :key="section.title" data-reveal>
        <h2 class="font-semibold">{{ section.title }}</h2>
        <div class="mt-3 space-y-3 text-black/65">
          <p v-for="paragraph in section.body" :key="paragraph">{{ paragraph }}</p>
        </div>
      </article>
    </div>

    <section class="mt-16 space-y-6" data-reveal>
      <div>
        <p class="text-black/40">{{ founders.eyebrow }}</p>
        <h2 class="mt-1 font-semibold">{{ founders.title }}</h2>
      </div>
      <p class="font-medium text-black/75">{{ founders.lead }}</p>
      <div class="space-y-3 text-black/65">
        <p v-for="paragraph in founders.body" :key="paragraph">{{ paragraph }}</p>
      </div>
      <p class="text-black/65 italic">"{{ founders.closing }}"</p>
      <div>
        <p class="font-semibold">{{ founders.signature }}</p>
        <p class="mt-0.5 text-sm text-black/45">{{ founders.signatureRole }}</p>
      </div>

      <div class="flex flex-wrap gap-8 pt-2">
        <NuxtLink
          v-for="person in people"
          :key="person.name"
          :to="person.href"
          target="_blank"
          rel="noreferrer"
          class="group block select-none">
          <div class="w-44 overflow-hidden rounded-2xl bg-black/4" style="aspect-ratio: 3/4">
            <img
              :src="person.image"
              :alt="person.name"
              class="h-full w-full object-cover grayscale transition duration-500 ease-out group-hover:grayscale-0 group-hover:scale-[1.03]" />
          </div>
          <div class="mt-3.5">
            <p class="text-sm font-semibold">{{ person.name }}</p>
            <p class="mt-0.5 text-xs text-black/45">{{ person.role }}</p>
            <p class="mt-2 text-xs text-black/30 transition-colors duration-200 group-hover:text-black/60">
              {{ person.linkLabel }} ↗
            </p>
          </div>
        </NuxtLink>
      </div>
    </section>
  </main>
</template>

