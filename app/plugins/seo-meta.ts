import { InferSeoMetaPlugin } from "@unhead/vue/plugins";

// og:title and og:description follow each page's title and description, and twitter:card goes large once there is an og:image
export default defineNuxtPlugin(() => {
  injectHead().use(InferSeoMetaPlugin());
});
