<!-- app/layouts/auth.vue -->
<template>
  <section class="flex flex-col items-center justify-center text-center">
    <NuxtLink to="/" class="mb-2"><UIcon name="i-dinkie-icons-keycap-number-sign-filled" class="size-8 text-black/30" /> </NuxtLink>
    <NuxtLink to="/" class="mb-3 text-2xl">raysdesk</NuxtLink>
    <slot />
  </section>
</template>
