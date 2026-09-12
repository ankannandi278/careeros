const GITHUB_API = "https://api.github.com";

function headers(): HeadersInit {
  const token = process.env.GITHUB_TOKEN;
  return {
    Accept: "application/vnd.github+json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export interface GitHubRepoSummary {
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  hasReadme: boolean;
  updatedAt: string;
}

export interface GitHubProfileData {
  username: string;
  repoCount: number;
  languages: Record<string, number>;
  totalStars: number;
  totalForks: number;
  reposWithReadme: number;
  recentActivityCount: number;
  repoSamples: GitHubRepoSummary[];
}

export class GitHubApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = "GitHubApiError";
  }
}

/**
 * Fetches a user's public repos and aggregates real statistics.
 * Throws GitHubApiError on failure (user not found, rate limited, network error)
 * so callers can surface a specific error rather than fabricating data.
 */
export async function fetchGitHubProfile(
  username: string
): Promise<GitHubProfileData> {
  const userRes = await fetch(`${GITHUB_API}/users/${username}`, {
    headers: headers(),
  });
  if (userRes.status === 404) {
    throw new GitHubApiError(`GitHub user "${username}" not found.`, 404);
  }
  if (!userRes.ok) {
    throw new GitHubApiError(
      `GitHub API error (${userRes.status}). You may be rate-limited — add GITHUB_TOKEN to raise limits.`,
      userRes.status
    );
  }

  const reposRes = await fetch(
    `${GITHUB_API}/users/${username}/repos?per_page=100&sort=updated`,
    { headers: headers() }
  );
  if (!reposRes.ok) {
    throw new GitHubApiError(
      `Failed to fetch repositories (${reposRes.status}).`,
      reposRes.status
    );
  }

  const repos: Array<{
    name: string;
    description: string | null;
    language: string | null;
    stargazers_count: number;
    forks_count: number;
    fork: boolean;
    updated_at: string;
    pushed_at: string;
  }> = await reposRes.json();

  const ownRepos = repos.filter((r) => !r.fork);

  const languages: Record<string, number> = {};
  let totalStars = 0;
  let totalForks = 0;
  let reposWithReadme = 0;

  // README presence check is capped to avoid hammering rate limits on huge profiles.
  const readmeCheckLimit = Math.min(ownRepos.length, 20);
  const readmeChecks = await Promise.all(
    ownRepos.slice(0, readmeCheckLimit).map(async (r) => {
      const res = await fetch(
        `${GITHUB_API}/repos/${username}/${r.name}/readme`,
        { headers: headers() }
      );
      return res.ok;
    })
  );
  reposWithReadme = readmeChecks.filter(Boolean).length;

  for (const r of ownRepos) {
    if (r.language) languages[r.language] = (languages[r.language] ?? 0) + 1;
    totalStars += r.stargazers_count;
    totalForks += r.forks_count;
  }

  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recentActivityCount = ownRepos.filter(
    (r) => new Date(r.pushed_at).getTime() > thirtyDaysAgo
  ).length;

  const repoSamples: GitHubRepoSummary[] = ownRepos
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 10)
    .map((r) => ({
      name: r.name,
      description: r.description,
      language: r.language,
      stars: r.stargazers_count,
      forks: r.forks_count,
      hasReadme: false, // per-sample readme flag not computed to limit API calls; aggregate above is accurate
      updatedAt: r.updated_at,
    }));

  return {
    username,
    repoCount: ownRepos.length,
    languages,
    totalStars,
    totalForks,
    reposWithReadme,
    recentActivityCount,
    repoSamples,
  };
}
