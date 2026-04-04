import pkg from "./package.json";

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",

  devtools: { enabled: false },

  modules: ["@nuxt/ui", "@nuxtjs/supabase"],

  css: ["~/assets/css/main.css"],

  runtimeConfig: {
    githubToken: process.env.GITHUB_TOKEN,
    githubRepo: process.env.GITHUB_REPO,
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

  fonts: {
    families: [
      {
        name: "Inter",
        provider: "google",
        weights: ["100 900"],
        styles: ["normal", "italic"],
      },
    ],
  },

  supabase: {
    redirect: false,
  },

  vite: {
    optimizeDeps: {
      include: ["vue-sonner", "markdown-it"],
    },
  },
});
