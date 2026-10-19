export default defineCachedEventHandler(
  async () => {
    const { githubRepo, githubToken } = useRuntimeConfig();

    const releases = await $fetch<GitHubRelease[]>(`https://api.github.com/repos/${githubRepo}/releases`, {
      headers: {
        ...(githubToken ? { Authorization: `Bearer ${githubToken}` } : {}),
        Accept: "application/vnd.github+json",
        "User-Agent": "arty-app",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      query: { per_page: 20 },
    });

    // GitHub returns assets, authors and URLs we never render; keep the payload small.
    return releases.map(({ body, name, published_at, tag_name }): GitHubRelease => ({ body, name, published_at, tag_name }));
  },
  {
    maxAge: 60 * 15,
    name: "github-releases",
    swr: true,
  },
);
