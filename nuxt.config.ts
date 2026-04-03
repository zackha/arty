import pkg from "./package.json";

const dbTarget = (process.env.APP_DB_TARGET || "real").toLowerCase() === "test" ? "TEST" : "REAL";
const envOrFallback = (key: string) => process.env[`${dbTarget}_SUPABASE_${key}`] || process.env[`SUPABASE_${key}`];
const supabaseUrl = envOrFallback("URL");
const supabaseKey = envOrFallback("KEY");
const supabaseSecretKey = envOrFallback("SECRET_KEY");

if (supabaseUrl) process.env.SUPABASE_URL = supabaseUrl;
if (supabaseKey) process.env.SUPABASE_KEY = supabaseKey;
if (supabaseSecretKey) process.env.SUPABASE_SECRET_KEY = supabaseSecretKey;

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
      dbTarget: dbTarget.toLowerCase(),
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
    url: supabaseUrl,
    key: supabaseKey,
    secretKey: supabaseSecretKey,
  },

  vite: {
    optimizeDeps: {
      include: ["vue-sonner", "markdown-it"],
    },
  },
});
