import pkg from "./package.json" with { type: "json" };

const nitroPreset = process.env.NITRO_PRESET || "cloudflare_module";

// Sign-in, setup and the desktop app's quick ticket window stay out of search results
const noindex = { headers: { "x-robots-tag": "noindex" } };

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",

  devtools: { enabled: false },

  //sourcemap: false,

  modules: ["@nuxt/ui", "@nuxtjs/supabase", "notivue/nuxt"],

  notivue: {
    limit: 3,
    notifications: { global: { duration: 3000 } },
  },

  nitro: {
    preset: nitroPreset,
    //sourceMap: false,
    // server/tasks; in development run one by hand at /_nitro/tasks/<name>
    experimental: { tasks: true },
    // Resend loads this optional peer only to render React emails, which Arty doesn't send (its mail is HTML):
    // an empty module keeps the build from needing it and React out of the server bundle
    alias: { "@react-email/render": "unenv/mock/empty" },
    ...(nitroPreset === "cloudflare_module"
      ? {
          // The same Wrangler config on every build, not only in Workers Builds: .output/server/wrangler.json
          // with main, assets and nodejs_compat, so `wrangler deploy` and `wrangler dev` work locally too.
          cloudflare: { deployConfig: true, nodeCompat: true },
          storage: {
            cache: {
              driver: "cloudflare-kv-binding",
              binding: "CACHE",
            },
          },
        }
      : {}),
  },

  $production: {
    // Cloudflare fires these from the cron triggers in wrangler.jsonc.
    nitro: { scheduledTasks: { "* * * * *": ["brief:refresh", "brief:email"] } },
  },

  css: ["~/assets/css/main.css"],

  runtimeConfig: {
    githubToken: "",
    githubRepo: "",
    openaiApiKey: "",
    openaiModel: "",
    anthropicApiKey: "",
    resendApiKey: "",
    resendWebhookSecret: "",
    mailFrom: "",
    appUrl: "",
    paddleApiKey: "",
    paddleWebhookSecret: "",
    turnKeyId: "",
    turnKeyApiToken: "",
    public: {
      version: pkg.version,
      inboundMailDomain: "",
      paddleClientToken: "",
      paddleSandbox: false,
      paddlePriceMonthly: "",
      paddlePriceYearly: "",
    },
  },

  app: {
    head: {
      title: "Arty",
      // Turkish everywhere: search engines read the language, and uppercase labels come out as BENİM, not BENIM
      htmlAttrs: { lang: "tr" },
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
        pages.push({ ...index, name: "brief", path: "/brief" });
      }
    },
  },

  routeRules: {
    // Emails load Inter from here, and a font from another origin needs this
    "/mail/**": { headers: { "access-control-allow-origin": "*" } },
    "/login": noindex,
    "/confirm": noindex,
    "/onboarding": noindex,
    "/quick-ticket": noindex,
  },

  ui: {
    colorMode: false,
  },

  // Icons the app names are bundled into the client, so they show at once (no fetch on first use, e.g. the
  // incoming call card). .ts files are scanned too: some names live in constants like utils/call.ts.
  icon: {
    clientBundle: { scan: { globInclude: ["app/**/*.{vue,ts}"] } },
  },

  fonts: {
    families: [
      {
        name: "Inter",
        provider: "google",
        weights: ["100 900"],
        styles: ["normal", "italic"],
        // Inter's optical size axis: browsers pick the tighter display cut by themselves as text grows
        providerOptions: { google: { experimental: { variableAxis: { opsz: [["14", "32"]] } } } },
      },
    ],
  },

  supabase: {
    redirect: false,
    // Realtime heartbeats run in a Web Worker, so background tabs aren't dropped by timer throttling.
    clientOptions: { realtime: { worker: true } },
    types: "../shared/types/database.types.ts",
  },

  vite: {
    optimizeDeps: {
      include: ["marked", "@tiptap/extension-task-list", "@tiptap/extension-task-item"],
    },
    //server: {
    //  allowedHosts: true,
    //},
  },
});
