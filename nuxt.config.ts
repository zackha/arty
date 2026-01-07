import tailwindcss from "@tailwindcss/vite";

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },

  hub: {
    db: {
      dialect: "postgresql",
      casing: "snake_case",
    },
  },

  modules: ["@nuxthub/core", "nuxt-auth-utils"],

  vite: {
    plugins: [tailwindcss()],
  },

  css: ["~/assets/css/main.css"],
});
