export default defineCachedEventHandler(
  async () => {
    const { githubRepo, githubToken } = useRuntimeConfig();

    return await $fetch<GitHubRelease[]>(`https://api.github.com/repos/${githubRepo}/releases`, {
      headers: {
        ...(githubToken ? { Authorization: `Bearer ${githubToken}` } : {}),
        Accept: "application/vnd.github+json",
        "User-Agent": "skarp-app",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      query: { per_page: 20 },
    });
  },
  {
    maxAge: 60 * 60 * 12,
    name: "github-releases",
    swr: true,
  },
);
