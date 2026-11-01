import type { RouterConfig } from "@nuxt/schema";

// Anchors glide to their section. Only anchors: a page change opens at its top at once.
export default {
  scrollBehaviorType: import.meta.client && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
} satisfies RouterConfig;
