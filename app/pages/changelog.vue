<script setup lang="ts">
useSeoMeta({
  title: "Changelog | Arty",
  description: "Arty’deki yeni özellikler, iyileştirmeler ve düzeltmeler; her sürümün notları tarih sırasıyla.",
});

const { data, pending } = useFetch<GitHubRelease[]>("/api/releases");

// One time zone, so the server and the browser agree on the day and the month
const DATE = { locale: "tr-TR", year: "numeric", month: "long", day: "numeric", timeZone: "Europe/Istanbul" } as const;
const MONTH = new Intl.DateTimeFormat(DATE.locale, { year: DATE.year, month: DATE.month, timeZone: DATE.timeZone });

// Drafts have no date yet
const releases = computed(() => (data.value ?? []).filter((release) => release.published_at));
const months = computed(() => {
  const groups = new Map<string, GitHubRelease[]>();
  for (const release of releases.value) {
    const label = MONTH.format(new Date(release.published_at!));
    groups.set(label, [...(groups.get(label) ?? []), release]);
  }
  // A tag's dots would not survive as a CSS id selector
  return [...groups].map(([label, list]) => ({ id: list[0]!.tag_name.replace(/\W/g, "-"), label, releases: list }));
});

const title = (release: GitHubRelease) => release.name || release.tag_name;

// The notes pad their lines with &nbsp;, which would push them out of line
const notes = (release: GitHubRelease) => releaseHtml(release.body?.replaceAll("&nbsp;", " "));
</script>

<template>
  <LandingDoc label="Ürün" first="Arty’de neler" second="değişti" :index="months">
    <template #lead>
      <template v-if="releases[0]">
        Son sürüm: {{ title(releases[0]) }},
        <NuxtTime :datetime="releases[0].published_at!" v-bind="DATE" />
      </template>
    </template>
    <p v-if="!releases.length" class="landing-lead">{{ pending ? "Yükleniyor..." : "Sürüm notlarına şu an ulaşılamıyor." }}</p>
    <template v-else>
      <section v-for="month in months" :id="month.id" :key="month.id">
        <!-- The line runs through the squares and ends at the first release; the newest is lit -->
        <article
          v-for="release in month.releases"
          :key="release.tag_name"
          class="landing-entry relative before:mt-[calc((round(1.25rem,2px)-round(0.5rem,2px))/2)] before:size-[round(0.5rem,2px)] before:bg-black/28 after:absolute after:top-[calc((round(1.25rem,2px)+round(0.5rem,2px))/2)] after:bottom-[calc((round(0.5rem,2px)-round(1.25rem,2px))/2)] after:left-[3px] after:w-0.5 after:bg-black/10"
          :class="[release === releases[0] && 'before:bg-blue-500 after:bg-linear-to-b after:from-blue-500 after:to-black/10', release === releases.at(-1) && 'pb-0 after:hidden']">
          <div>
            <NuxtTime :datetime="release.published_at!" v-bind="DATE" class="block text-[0.9375rem] leading-[round(1.25rem,2px)] text-black/62" />
            <h2 class="landing-entry-title mt-[round(0.25rem,2px)] tracking-[-0.01em]">{{ title(release) }}</h2>
            <div class="landing-release" lang="en" v-html="notes(release)" />
          </div>
        </article>
      </section>
    </template>
  </LandingDoc>
</template>
