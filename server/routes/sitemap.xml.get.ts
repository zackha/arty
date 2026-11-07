// The public pages, at the same addresses as their canonical links. The app's own pages need a session and aren't listed.
const PAGES = ["/", "/talep-yonetimi", "/story", "/faq", "/changelog", "/terms", "/privacy", "/refund"];

export default defineEventHandler((event) => {
  setHeader(event, "content-type", "application/xml; charset=utf-8");
  const urls = PAGES.map((path) => `<url><loc>${SITE_URL}${path}</loc></url>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
});
