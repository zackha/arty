const fetchReleases = async (githubRepo: string, githubToken?: string) =>
  await $fetch<GitHubRelease[]>(`https://api.github.com/repos/${githubRepo}/releases`, {
    headers: {
      ...(githubToken ? { Authorization: `Bearer ${githubToken}` } : {}),
      Accept: "application/vnd.github+json",
      "User-Agent": "skarp-app",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    query: {
      per_page: 20,
    },
  });

export default defineCachedEventHandler(async () => {
  const { githubRepo, githubToken } = useRuntimeConfig();

  if (!githubRepo) {
    throw createError({
      statusCode: 500,
      statusMessage: "GITHUB_REPO is missing",
    });
  }

  try {
    return await fetchReleases(githubRepo, githubToken);
  } catch (error: any) {
    if (githubToken && [401, 403].includes(error?.statusCode ?? 0)) {
      try {
        return await fetchReleases(githubRepo);
      } catch {
      }
    }

    throw createError({
      statusCode: error?.statusCode ?? 500,
      statusMessage: error?.statusMessage ?? "Failed to fetch GitHub releases",
      data: error?.data,
    });
  }
}, {
  maxAge: 60 * 5,
  name: "github-releases",
  swr: true,
});
