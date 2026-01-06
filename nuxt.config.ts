// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  hub: {
    db: {
      dialect: 'postgresql',
      casing: 'snake_case',
    },
  },

  modules: ['@nuxthub/core', 'nuxt-auth-utils']
})