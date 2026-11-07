<script setup lang="ts">
// The frame of the public marketing pages. Below laptops the page leaves the app's width-scaled rem.
// One address per page for search engines and share cards: https, no query string, no trailing slash.
const route = useRoute();
const url = computed(() => `${SITE_URL}${route.path.replace(/\/+$/, "") || "/"}`);

useHead({ htmlAttrs: { class: "scroll-pt-[round(4rem,2px)] max-lg:text-[100%]" }, link: [{ rel: "canonical", href: url }] });
useSeoMeta({
  ogUrl: url,
  ogType: "website",
  ogSiteName: "Arty",
  ogLocale: "tr_TR",
  ogImage: `${SITE_URL}/og.png`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: "Arty: Ekibinizin bütün işi tek uygulamada",
});
</script>

<template>
  <div class="flow-root overflow-x-clip bg-white text-base text-zinc-900 [--g:round(3.75rem,1px)]">
    <LandingHeader />
    <slot />
  </div>
</template>
