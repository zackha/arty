<script setup lang="ts">
import MarkdownIt from "markdown-it";

const markdown = new MarkdownIt({ breaks: true, linkify: true });
const { data: releases, pending } = await useLazyFetch<GitHubRelease[]>("/api/releases", { default: () => [] });
</script>

<template>
  <main class="mx-auto max-w-3xl px-6 py-16">
    <header class="mb-10">
      <NuxtLink to="/" class="text-black/50 hover:text-black">Ana sayfa</NuxtLink>
      <h1 class="mt-3 text-2xl font-bold">Changelog</h1>
      <p class="mt-1 text-black/45">
        <template v-if="releases?.[0]?.published_at">
          <NuxtTime :datetime="releases[0].published_at" locale="tr-TR" relative numeric="always" />
          güncellendi
        </template>
      </p>
    </header>

    <div v-if="pending" class="text-black/40">Yükleniyor...</div>

    <div v-else class="space-y-10">
      <article v-for="(release, index) in releases" :key="release.id">
        <NuxtTime v-if="release.published_at" :datetime="release.published_at" locale="tr-TR" year="numeric" month="long" day="2-digit" class="font-semibold" />
        <p class="text-black/50">{{ release.name || release.tag_name }}</p>
        <div v-if="index === 0 && release.assets?.length" class="mt-3 flex flex-wrap gap-2">
          <a
            v-for="asset in release.assets"
            :key="asset.id"
            :href="asset.browser_download_url"
            target="_blank"
            rel="noopener noreferrer"
            class="rounded-full border border-black/10 px-3 py-1 text-sm text-black/60 hover:bg-black/5">
            {{ asset.name }}
          </a>
        </div>
        <div class="release-body mt-3 text-black/65" v-html="markdown.render(release.body || '')"></div>
      </article>
    </div>
  </main>
</template>

<style>
.release-body a,
.release-body h5 {
  display: none;
  font-size: 0;
}
.release-body h3 {
  font-weight: 600;
}
.release-body ul {
  margin: 0.5rem 0;
  padding-left: 1.5rem;
}
</style>
