<script setup lang="ts">
useSeoMeta({ title: "Skarp - Our Story" });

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
    body: "Skarp'ın hikayesi, kurucuların birbirine söylediği basit ama güçlü bir cümleyle başladı: 'Gel, beraber bir şeyler yapalım.' Bu cümle bizim için yalnızca yeni bir girişimin başlangıcı değildi; birlikte üretme isteğinin, ortak bir vizyon kurma arzusunun ve bir yerden başlama kararının ilk adımıydı.",
  },
  {
    title: "İlk Soru",
    body: "Bu ilk adımın ardından kendimize doğal olarak şu soruyu sorduk: 'Neler yapabiliriz?' Aslında yapabileceğimiz, bugün de yarın da yapmayı istediğimiz çok fazla şey vardı. Fikir çoktu, ihtiyaç çoktu, heyecan çoktu. Ama bütün bu isteklerin içinde en önemli gerçek şuydu: Bir yerden başlamak gerekiyordu.",
  },
  {
    title: "İhtiyaçtan Ürüne",
    body: "Biz de başlangıç noktamızı kendi ihtiyacımızda bulduk. Uzun zamandır 'Böyle bir ürün olsa gerçekten çok iyi olur' dediğimiz bir fikir vardı. İş takibini, ekip içi iletişimi, notları ve süreç görünürlüğünü tek merkezde toplamak istiyorduk. Sürekli farklı araçlara bölünen işleyişin daha sade, daha temiz ve daha yönetilebilir bir hale gelmesini arıyorduk. Skarp, tam olarak bu ihtiyacın içinden doğdu.",
  },
  {
    title: "Yaklaşımımız",
    body: "Skarp'ı geliştirirken önceliğimiz çok büyük görünmek değil, doğru yerden başlamak oldu. Önce bizim gerçekten kullanmak isteyeceğimiz, ihtiyaç duyduğumuz ve eksikliğini hissettiğimiz ürünü kurmaya karar verdik. Bu nedenle çalışanların ve ekiplerin rahatlıkla kullanabileceği; süreçlerin ve iş akışlarının görülebilir, izlenebilir ve raporlanabilir olduğu; işlerin ise olabildiğince hızlı şekilde sonuçlandırılabildiği bir sistem üzerine ar-ge çalışmalarına başladık. Yaklaşımımız hep aynı kaldı: İşi karmaşıklaştırmak değil, sadeleştirmek.",
  },
  {
    title: "Bugün ve Sonrası",
    body: "Bugün Skarp, bizim için yalnızca bir proje değil; doğru yerden başlamanın somut karşılığıdır. Önce kendi ihtiyacımızı çözen bir ürün inşa etmeye karar verdik, şimdi ise bunu benzer sorunları yaşayan ekipler için daha güçlü hale getiriyoruz. Önümüzde hâlâ çok iş var ve yapmayı istediğimiz çok şey bulunuyor. Raporlama, analiz, yapay zeka destekli içgörüler, takvim görünümü ve süreçlerin zaman boyutunu daha görünür kılan yeni katmanlar bu yolculuğun devamı. Ama çıkış noktamız değişmiyor: Gerçek bir ihtiyacı çözen, sade, güçlü ve gerçekten kullanılan bir ürün inşa etmek.",
  },
];
</script>

<template>
  <main class="mx-auto max-w-3xl px-6 py-16">
    <header class="mb-10" data-reveal>
      <NuxtLink to="/" class="text-black/50 hover:text-black">Ana sayfa</NuxtLink>
      <h1 class="mt-3 text-2xl font-bold">Our Story</h1>
      <p class="mt-1 text-black/45">Skarp'ın neden başladığını ve nasıl şekillendiğini anlatan kısa hikayemiz</p>
    </header>

    <section class="space-y-10">
      <article v-for="section in sections" :key="section.title" data-reveal>
        <h2 class="font-semibold">{{ section.title }}</h2>
        <p class="mt-3 text-black/65">{{ section.body }}</p>
      </article>
    </section>

    <section class="mt-16" data-reveal>
      <h2 class="font-semibold">Biz Kimiz</h2>
      <div class="mt-4 flex flex-wrap gap-5">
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
