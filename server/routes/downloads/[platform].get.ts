import { getRouterParam, sendRedirect } from "h3";

const assetNames = {
  mac: /-mac-arm64\.dmg$/i,
  win: /-win-x64-setup\.exe$/i,
} as const;

export default defineEventHandler(async (event) => {
  const platform = getRouterParam(event, "platform") as keyof typeof assetNames;
  const pattern = assetNames[platform];
  if (!pattern) throw createError({ statusCode: 404, statusMessage: "Download not found" });

  const { githubRepo, githubToken } = useRuntimeConfig();
  if (!githubRepo || !githubToken) throw createError({ statusCode: 503, statusMessage: "Downloads are not configured" });

  const releases = await $fetch<Array<{ draft: boolean; assets: Array<{ id: number; name: string }> }>>(`https://api.github.com/repos/${githubRepo}/releases`, {
    headers: {
      Authorization: `Bearer ${githubToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "arty-app",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    query: { per_page: 20 },
  });

  const asset = releases.find((release) => !release.draft)?.assets.find((item) => pattern.test(item.name));
  if (!asset) throw createError({ statusCode: 404, statusMessage: "Download not found" });

  const response = await fetch(`https://api.github.com/repos/${githubRepo}/releases/assets/${asset.id}`, {
    headers: {
      Authorization: `Bearer ${githubToken}`,
      Accept: "application/octet-stream",
      "User-Agent": "arty-app",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });

  if (!response.ok || !response.url) throw createError({ statusCode: 502, statusMessage: "Download is unavailable" });
  return sendRedirect(event, response.url);
});
