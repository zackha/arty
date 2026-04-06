export default defineCachedEventHandler(async () => {
  const { githubRepo, githubToken } = useRuntimeConfig();

  return await $fetch<GitHubRelease[]>(`https://api.github.com/repos/${githubRepo}/releases`, {
    headers: {
      ...(githubToken ? { Authorization: `Bearer ${githubToken}` } : {}),
      Accept: "application/vnd.github+json",
    },
    query: {
      per_page: 20,
    },
  });
}, {
  maxAge: 60 * 5,
  name: "github-releases",
  swr: true,
});
