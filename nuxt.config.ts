import pkg from "./package.json";

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",

  devtools: { enabled: false },

  modules: ["@nuxt/ui", "@nuxtjs/supabase", "notivue/nuxt"],

  notivue: {
    limit: 3,
    notifications: { global: { duration: 3000 } },
  },

  nitro: {
    storage: {
      cache: {
        driver: "cloudflare-kv-binding",
        binding: "CACHE",
      },
    },
    devStorage: {
      cache: {
        driver: "memory",
      },
    },
  },

  css: ["~/assets/css/main.css"],

  runtimeConfig: {
    githubToken: "",
    githubRepo: "",
    openaiApiKey: "",
    openaiModel: "",
    resendApiKey: "",
    mailFrom: "",
    appUrl: "",
    public: {
      version: pkg.version,
    },
  },

  app: {
    head: {
      title: "Arty",
      meta: [{ name: "theme-color", content: "#ffffff" }],
      link: [
        { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
        { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
        { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
    },
    pageTransition: { name: "page", mode: "out-in" },
  },

  hooks: {
    "pages:extend"(pages) {
      const index = pages.find((p) => p.name === "index");
      if (index) {
        pages.push({ ...index, name: "ticket", path: "/ticket/:number" });
        pages.push({ ...index, name: "messages", path: "/messages" });
        pages.push({ ...index, name: "notes", path: "/notes" });
      }
    },
  },

  routeRules: {
    "/faq": { cache: { maxAge: 60 * 15, swr: true } },
    "/terms": { cache: { maxAge: 60 * 15, swr: true } },
    "/privacy": { cache: { maxAge: 60 * 15, swr: true } },
    "/story": { cache: { maxAge: 60 * 15, swr: true } },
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
    types: "../shared/types/database.types.ts",
  },

  vite: {
    optimizeDeps: {
      include: [
        "marked",
        "@tiptap/extension-task-list",
        "@tiptap/extension-task-item",
        "@nuxt/ui > prosemirror-state",
        "@nuxt/ui > prosemirror-transform",
        "@nuxt/ui > prosemirror-model",
        "@nuxt/ui > prosemirror-view",
        "@nuxt/ui > prosemirror-gapcursor",
      ],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("prosemirror") || id.includes("@tiptap")) {
              return "vendor-editor";
            }
            if (id.includes("@supabase")) {
              return "vendor-supabase";
            }
            if (id.includes("marked")) {
              return "vendor-marked";
            }
          },
        },
      },
    },
  },
});
