<script setup lang="ts">
defineProps<{ entry: LandingEntry }>();
</script>

<template>
  <article v-if="'by' in entry" class="relative flex gap-4">
    <LandingDemoAvatar :person="entry.by" class="in-[.story]:max-lg:hidden" />
    <div
      class="min-w-0 flex-1 overflow-hidden rounded-xl border border-black/10 bg-neutral-50 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-[border-color,box-shadow] duration-220 in-[.fresh]:border-[#51a2ff] in-[.fresh]:shadow-[0_0_0_3px_rgb(43_127_255/0.14)]">
      <div class="flex items-center gap-2 px-4 py-2">
        <b class="font-semibold max-lg:whitespace-nowrap">{{ LANDING_PEOPLE[entry.by].name }}</b>
        <time class="text-black/40 max-lg:whitespace-nowrap">{{ entry.when }}</time>
        <span
          v-if="entry.views"
          class="-ml-0.5 inline-flex items-center gap-1 text-xs text-black/40 before:mr-0.5 before:text-[0.625rem] before:content-['•'] in-[.story]:max-lg:hidden">
          <UiSystemIcon name="eye" weight="medium" class="size-3.5" />{{ entry.views }}
        </span>
        <UiSystemIcon name="ellipsis" weight="medium" class="ml-auto size-4 text-black/55" />
      </div>
      <div class="rounded-t-xl border-t border-black/10 bg-white px-4 py-3 leading-5 wrap-anywhere">
        {{ entry.text }}
        <template v-if="entry.mention"
          ><span class="font-medium text-blue-700">{{ entry.mention }}</span> {{ entry.tail }}</template
        >
        <span v-if="entry.file" class="mt-2.5 flex h-7.5 w-max max-w-full items-center gap-1.5 rounded-full border border-black/10 pr-2.75 pl-2 text-xs font-medium">
          <UiSystemIcon name="text.document" weight="medium" class="size-3.75 text-black/55" />{{ entry.file }}
        </span>
      </div>
    </div>
  </article>
  <div v-else class="relative flex items-center gap-1.5 py-2.5 pl-15 leading-[1.375rem] text-black/50 in-[.story]:pl-1">
    <span
      class="mr-1 flex size-8 shrink-0 items-center justify-center rounded-full"
      :class="entry.status ? [STATUS_META[entry.status].tab, 'text-white'] : 'bg-zinc-100 text-black/55 ring-1 ring-black/10 ring-inset'">
      <UiSystemIcon :name="entry.status ? STATUS_META[entry.status].icon : 'person.2'" weight="medium" class="size-4" />
    </span>
    <LandingDemoAvatar :person="entry.actor" :size="18" />
    <span>
      <b class="font-medium text-black">{{ LANDING_PEOPLE[entry.actor].first }}</b> {{ entry.before }}
      <b class="font-medium text-black underline-offset-2" :class="{ underline: entry.status }">{{ entry.strong }}</b
      >{{ entry.after }}
      <time class="ml-0.5 text-black/30">{{ entry.when }}</time>
    </span>
  </div>
</template>
