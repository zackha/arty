<script setup lang="ts">
const description = "Arty, ekibinizin taleplerini, onaylarını, mesajlarını ve görüntülü görüşmelerini tek uygulamada toplar. Mac, Windows ve tarayıcıda. 14 gün ücretsiz.";

useSeoMeta({ title: "Arty: Talep yönetimi ve ekip iletişimi tek uygulamada", description });

// Who Arty is, the name it goes by in results and what it costs, said outright since other products share the name
const home = `${SITE_URL}/`;
const org = { "@id": `${home}#organization` };
const proOffer = (name: string, price: number) => ({ "@type": "Offer", name, price: price.toFixed(2), priceCurrency: "USD" });
useStructuredData({
  "@graph": [
    { "@type": "Organization", ...org, name: "Arty", url: home, logo: `${SITE_URL}/android-chrome-512x512.png`, email: "destek@arty.so", sameAs: [LANDING_LINKEDIN] },
    { "@type": "WebSite", name: "Arty", alternateName: "arty.so", url: home, inLanguage: "tr", publisher: org },
    {
      "@type": "SoftwareApplication",
      name: "Arty",
      url: home,
      description,
      applicationCategory: "BusinessApplication",
      operatingSystem: "macOS, Windows, Web",
      publisher: org,
      // What is charged for each billing period, as the pricing section says it
      offers: [proOffer("Pro, aylık ödeme: kullanıcı başına ayda", PLAN_PRICE.monthly), proOffer("Pro, yıllık ödeme: kullanıcı başına yılda", PLAN_PRICE.yearly * 12)],
    },
  ],
});
</script>

<template>
  <LandingPage>
    <main id="top">
      <LandingHero />
      <LandingShowcase />
      <LandingTools />
      <LandingTickets />
      <LandingBrief />
      <LandingTalk />
      <LandingStart />
      <LandingPricing />
      <LandingFaq />
    </main>
    <LandingFooter />
  </LandingPage>
</template>
