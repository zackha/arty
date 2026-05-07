<script setup lang="ts">
const props = defineProps<{ error?: { statusCode?: number; statusMessage?: string; message?: string } }>();

const route = useRoute();
const statusCode = computed(() => props.error?.statusCode ?? 500);
const message = computed(() => props.error?.statusMessage || props.error?.message || "beklenmedik bir hata olustu");
</script>

<template>
  <main class="relative grid min-h-screen place-items-center bg-black px-6 text-green-500">
    <img class="absolute size-full opacity-10" src="/ascii-logo.svg" alt="Logo" />

    <div class="z-10 font-mono">
      <pre class="text-lg">
hata {{ statusCode }}
{{ message }}: {{ route.fullPath }}

<span class="animate-pulse">></span> geri donmek icin:
</pre>
      <NuxtLink class="mt-2 inline-block border border-current bg-green-500 px-2.5 py-1 text-black hover:bg-transparent hover:text-green-500" to="/"> ana sayfa </NuxtLink>
    </div>
  </main>
</template>
