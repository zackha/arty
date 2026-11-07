<script setup lang="ts">
useSeoMeta({
  title: "Hikayemiz | Arty",
  description: "Arty, büyüyen bir organizasyonda yaşadığımız görünürlük sorununu çözmek için doğdu. Kuruluş hikayemiz, ilkelerimiz ve yol haritamız.",
});

const PRINCIPLES = [
  { title: "Sade arayüz", image: "/brand/sade.webp" },
  { title: "Net iş akışı", image: "/brand/net.webp" },
  { title: "Gereksiz ayar yok", image: "/brand/az.webp" },
];
const JOURNEY = [
  { when: "Sırada", title: "Raporlama ve karar destek", text: "Yapay zeka destekli süreç analizi ve yöneticiler için daha güçlü bir görünürlük.", next: true },
  { when: "Ekim 2026", title: "Günlük özet", text: "Açık talepler okunuyor, sabah ilk bakılacak şey belli oluyor." },
  { when: "Ekim 2026", title: "Görüntülü görüşme", text: "Görüşme ve ekran paylaşımı aynı pencereye geldi." },
  { when: "Nisan 2026", title: "Mesajlar ve notlar", text: "Konuşmalar ve kişisel düzen talebin yanında yerini aldı." },
  { when: "Mart 2026", title: "Masaüstü uygulaması", text: "Arty kendi penceresinde açılmaya başladı." },
  { when: "Ocak 2026", title: "Başlangıç", text: "Yaşadığımız sorunu çözmek için ilk satırları yazdık." },
];
const FOUNDERS = [
  { name: "Recep Ay", role: "CEO, Kurucu", href: "https://tr.linkedin.com/in/recep-ay-03b045309", image: "/recep.png", position: "object-[42%_30%]" },
  { name: "Sefa Bulak", role: "COO, Kurucu Ortak", href: "https://github.com/zackha", image: "/sefa.png", position: "object-[50%_30%]" },
];
const LETTER = [
  "Büyüyen bir şirkette en çok zorlayan şey iş yükü değil, görünürlük kaybıdır. Kimin ne yaptığını bilmemek, hangi işin nerede durduğunu anlamamak, bir konuşmanın neden olduğunu hatırlayamamak. Bunlar küçük görünür ama birikince operasyonu felç eder.",
  "Bu deneyimi yaşadık. Arty’yi bu yüzden kuruyoruz; sorunu teoriden değil, pratikten biliyoruz.",
  "Gerçek şirketlerin gerçek ihtiyaçlarına dokunan bir ürün olarak büyümesini istiyoruz. Bizimle birlikte olduğunuz için teşekkür ederiz.",
];
const HEADLINE = "text-[5rem] leading-[round(5.125rem,2px)] tracking-[-0.032em] whitespace-nowrap max-lg:text-[2.625rem] max-lg:leading-[round(3rem,2px)] max-lg:whitespace-normal";
const BODY = "text-[1.125rem] leading-[round(1.75rem,2px)] tracking-[-0.01em] text-pretty text-black/62";
</script>

<template>
  <LandingPage>
    <main>
      <!-- The headline opens around the logo, as the logo opens from its centre -->
      <section class="bg-desert-storm-50 relative overflow-hidden bg-[radial-gradient(38rem_30rem_at_50%_50%,rgb(77_171_247/0.16),rgb(77_171_247/0))]">
        <LandingCorners muted />
        <h1
          class="landing-wrap relative grid min-h-[round(46rem,2px)] grid-rows-[auto_auto] py-[round(4.5rem,2px)] max-lg:min-h-0 max-lg:grid-rows-none max-lg:gap-[round(1rem,2px)] max-lg:pt-[round(2rem,2px)] max-lg:pb-[round(3rem,2px)]">
          <span class="z-1 self-start" :class="HEADLINE"> Arty, bir yazılım<br />fikrinden değil, </span>
          <img
            src="/brand/logo-3d.webp"
            alt=""
            width="1200"
            height="1200"
            class="absolute top-1/2 left-1/2 size-[26rem] -translate-1/2 animate-[landing-float_7s_ease-in-out_infinite] drop-shadow-[0_32px_36px_rgb(5_20_29/0.18)] select-none motion-reduce:animate-none max-[1240px]:size-[20rem] max-lg:static max-lg:row-start-2 max-lg:size-[13rem] max-lg:translate-0 max-lg:animate-none max-lg:justify-self-center" />
          <span class="z-1 self-end justify-self-end text-right max-lg:row-start-3" :class="HEADLINE"> yönetim<br />deneyiminden doğdu<span class="landing-stop">.</span> </span>
        </h1>
      </section>

      <LandingSection>
        <div
          class="mx-auto max-w-[48rem] space-y-[round(1.75rem,2px)] text-[1.875rem] leading-[round(2.5rem,2px)] tracking-[-0.024em] text-pretty text-black/54 max-lg:text-[1.375rem] max-lg:leading-[round(2rem,2px)] [&_b]:font-normal [&_b]:text-zinc-900">
          <p><b>100’den fazla kişinin çalıştığı bir organizasyonun içindeydik.</b> İşler büyüdükçe takip zorlaşıyor, iletişim dağılıyor, sorumluluklar görünmez hale geliyordu.</p>
          <p>
            Piyasadaki araçlar ya fazla karmaşıktı ya da şirket içi operasyonun gerçek ihtiyacına yanıt vermiyordu. Talep ayrı yerde, mesajlaşma ayrı yerde, not ayrı yerde.
            <b>Bu dağınıklığın bedeli her gün ödeniyordu.</b>
          </p>
          <p>
            Mevcut araçlara uyum sağlamak yetmiyordu. Sıfırdan bir yaklaşım gerekiyordu: iş takibinin, iletişimin ve kişisel düzenin aynı alanda birlikte çalıştığı bir platform.
          </p>
          <p><b>Arty bu ihtiyaçtan doğdu. Masa başında değil, sahada yaşanmış bir sorunun cevabı olarak.</b></p>
        </div>
      </LandingSection>

      <LandingSection off>
        <div
          class="mb-[round(3rem,2px)] grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] items-end gap-8 max-lg:mb-[round(2rem,2px)] max-lg:grid-cols-1 max-lg:gap-[round(1.25rem,2px)]">
          <h2 class="landing-title">Teknolojiye bakışımız<span class="landing-stop">.</span></h2>
          <p :class="BODY">
            Teknoloji işi kolaylaştırmalı, karmaşıklaştırmamalı. Bir platformu güçlü yapan özellik sayısı değildir. Kullanıcının neye ihtiyacı olduğunu doğru anlamak ve bunu
            sürtünmesiz sunmaktır.
          </p>
        </div>
        <div class="grid grid-cols-3 gap-[round(1rem,2px)] max-lg:grid-cols-1">
          <figure v-for="item in PRINCIPLES" :key="item.title">
            <div class="bg-desert-storm-100 relative h-[round(calc((var(--wrap)-2rem)/3*0.625),2px)] overflow-hidden rounded-xl max-lg:aspect-16/10 max-lg:h-auto">
              <img :src="item.image" alt="" width="1056" height="660" loading="lazy" class="size-full object-cover select-none" />
            </div>
            <figcaption class="landing-subtitle mt-[round(1rem,2px)] text-[1.25rem] leading-[round(1.75rem,2px)]">{{ item.title }}</figcaption>
          </figure>
        </div>
      </LandingSection>

      <LandingSection>
        <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-start max-lg:grid-cols-1">
          <div class="sticky top-[round(6.5rem,2px)] pr-12 max-lg:static max-lg:pr-0 max-lg:pb-[round(2rem,2px)]">
            <h2 class="landing-title">Yolumuz<span class="landing-stop">.</span></h2>
            <p class="mt-[round(1.5rem,2px)]" :class="BODY">Hedef değişmiyor: şirketlerin büyürken daha düzenli, daha görünür ve daha hızlı çalışması.</p>
          </div>
          <ol
            class="relative pl-[round(2.5rem,2px)] before:absolute before:top-[round(1.375rem,2px)] before:bottom-[round(2.5rem,2px)] before:left-[3px] before:w-0.5 before:bg-linear-to-b before:from-blue-500 before:to-black/10 before:to-22%">
            <li v-for="step in JOURNEY" :key="step.title" class="relative pt-[round(1.5rem,2px)] pb-[round(2.25rem,2px)]">
              <span
                class="absolute top-[round(1.75rem,2px)] -left-[round(2.5rem,2px)] size-[round(0.5rem,2px)]"
                :class="step.next ? 'bg-white shadow-[inset_0_0_0_2px_var(--color-blue-500)]' : 'bg-blue-500'" />
              <time class="block text-[0.9375rem] leading-[round(1.375rem,2px)]" :class="step.next ? 'text-[#0d79d0]' : 'text-black/62'">{{ step.when }}</time>
              <h3 class="mt-[round(0.5rem,2px)] text-[1.75rem] leading-[round(2.25rem,2px)] tracking-[-0.022em] max-lg:text-[1.375rem] max-lg:leading-[round(1.875rem,2px)]">
                {{ step.title }}
              </h3>
              <p class="mt-[round(0.375rem,2px)] text-[1.0625rem] leading-[round(1.625rem,2px)] tracking-[-0.008em] text-black/62">{{ step.text }}</p>
            </li>
          </ol>
        </div>
      </LandingSection>

      <LandingSection off>
        <div class="grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] items-start gap-8 max-lg:grid-cols-1">
          <div class="pr-16 max-lg:pr-0">
            <p class="landing-label"><span class="landing-mark" />Kuruculardan</p>
            <h2 class="landing-title mt-[round(1.25rem,2px)] text-balance">İşin takibi dağılmasın diye<span class="landing-stop">.</span></h2>
            <p class="mt-[round(1.75rem,2px)] text-2xl leading-[round(2.125rem,2px)] tracking-[-0.02em] text-pretty">
              Arty’yi, ekiplerin daha net çalışabildiği ve yöneticilerin işleyişi daha sağlıklı görebildiği bir düzen kurmak için geliştiriyoruz.
            </p>
            <div class="mt-[round(1.5rem,2px)] space-y-[round(1rem,2px)]">
              <p v-for="paragraph in LETTER" :key="paragraph" :class="BODY">{{ paragraph }}</p>
            </div>
            <p class="mt-[round(2rem,2px)] text-[1.125rem] leading-[round(1.5rem,2px)] tracking-[-0.012em]">
              Recep Ay ve Sefa Bulak
              <small class="mt-[round(0.125rem,2px)] block text-[0.9375rem] leading-[round(1.375rem,2px)] text-black/62">Arty kurucuları</small>
            </p>
          </div>
          <div class="grid grid-cols-2 gap-[round(1rem,2px)]">
            <NuxtLink v-for="person in FOUNDERS" :key="person.name" :to="person.href" target="_blank" class="group block select-none">
              <img
                :src="person.image"
                :alt="person.name"
                width="1000"
                height="1000"
                loading="lazy"
                class="aspect-4/5 w-full rounded-xl object-cover contrast-106 grayscale transition-[filter] duration-400 group-hover:grayscale-0 motion-reduce:transition-none"
                :class="person.position" />
              <p class="landing-subtitle mt-[round(1rem,2px)]">{{ person.name }}</p>
              <p class="mt-[round(0.125rem,2px)] text-[0.875rem] leading-[round(1.375rem,2px)] text-black/62">{{ person.role }}</p>
            </NuxtLink>
          </div>
        </div>
      </LandingSection>
    </main>
    <LandingFooterScape />
  </LandingPage>
</template>
