import { getRouterParam, sendRedirect } from "h3";

// Desktop installers live on R2 beside the latest*.yml that electron-updater reads (uploaded by scripts/release.mjs),
// so the download links send visitors to the installer that file names.
const DOWNLOADS_URL = "https://downloads.arty.so";
const feeds = {
  mac: { manifest: "latest-mac.yml", installer: /\.dmg$/i },
  win: { manifest: "latest.yml", installer: /\.exe$/i },
} as const;

export default defineEventHandler(async (event) => {
  const platform = getRouterParam(event, "platform") ?? "";
  if (!Object.hasOwn(feeds, platform)) throw createError({ statusCode: 404, statusMessage: "Download not found" });
  const feed = feeds[platform as keyof typeof feeds];

  const manifest = await $fetch<string>(`${DOWNLOADS_URL}/${feed.manifest}`, { responseType: "text" }).catch(() => "");
  const file = [...manifest.matchAll(/url:\s*(\S+)/g)].map((match) => match[1]!).find((url) => feed.installer.test(url));
  if (!file) throw createError({ statusCode: 503, statusMessage: "Download is unavailable" });

  return sendRedirect(event, `${DOWNLOADS_URL}/${file}`);
});
