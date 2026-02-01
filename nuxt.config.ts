import pkg from "./package.json";

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",

  devtools: { enabled: false },

  modules: ["@nuxt/ui", "@nuxtjs/supabase"],

  css: ["~/assets/css/main.css"],

  runtimeConfig: {
    openaiApiKey: process.env.OPENAI_API_KEY,
    openaiModel: process.env.OPENAI_MODEL,
    public: {
      version: pkg.version,
    },
  },

  app: {
    pageTransition: { name: "page", mode: "out-in" },
  },

  ui: {
    colorMode: false,
  },

  supabase: {
    redirect: false,
  },
});
