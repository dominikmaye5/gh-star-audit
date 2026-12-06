import type { RepoTelemetryInput } from "./scorer";

interface GitHubRepoResponse {
  full_name: string;
  stargazers_count: number;
  forks_count: number;
  subscribers_count?: number;
  watchers_count?: number;
  open_issues_count: number;
  license?: { spdx_id?: string } | null;
  description?: string | null;
  topics?: string[];
  pushed_at?: string;
}

interface StarEventResponse {
  starred_at?: string;
}

export async function fetchRepoTelemetry(repo: string, token?: string): Promise<RepoTelemetryInput> {
  const clean = repo.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/^\/+|\/+$/g, "");
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(clean)) {
    throw new Error(`Invalid GitHub repository slug: ${repo}`);
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "gh-star-audit/0.1",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const repoRes = await fetch(`https://api.github.com/repos/${clean}`, { headers });
  if (!repoRes.ok) {
    throw new Error(`GitHub API ${repoRes.status} for ${clean}`);
  }
  const meta = (await repoRes.json()) as GitHubRepoResponse;

  let hasReleases = false;
  try {
    const relRes = await fetch(`https://api.github.com/repos/${clean}/releases?per_page=1`, { headers });
    if (relRes.ok) {
      const rels = (await relRes.json()) as unknown[];
      hasReleases = Array.isArray(rels) && rels.length > 0;
    }
  } catch {
    hasReleases = false;
  }

  const sampledStarDates: string[] = [];
  try {
    const lastPage = Math.max(1, Math.min(400, Math.ceil((meta.stargazers_count || 1) / 100)));
    const starRes = await fetch(
      `https://api.github.com/repos/${clean}/stargazers?per_page=100&page=${lastPage}`,
      { headers: { ...headers, Accept: "application/vnd.github.star+json" } },
    );
    if (starRes.ok) {
      const events = (await starRes.json()) as StarEventResponse[];
      if (Array.isArray(events)) {
        for (const ev of events) {
          if (ev?.starred_at) sampledStarDates.push(ev.starred_at);
        }
      }
    }
  } catch {
    sampledStarDates.length = 0;
  }

  const pushedMs = meta.pushed_at ? Date.parse(meta.pushed_at) : Date.now();
  const daysSinceLastPush = Math.max(0, Math.floor((Date.now() - pushedMs) / 86_400_000));

  return {
    repo: meta.full_name || clean,
    stars: meta.stargazers_count ?? 0,
    forks: meta.forks_count ?? 0,
    watchers: meta.subscribers_count ?? meta.watchers_count ?? 0,
    openIssues: meta.open_issues_count ?? 0,
    hasLicense: Boolean(meta.license?.spdx_id && meta.license.spdx_id !== "NOASSERTION"),
    hasDescription: Boolean(meta.description && meta.description.trim().length >= 12),
    topicsCount: Array.isArray(meta.topics) ? meta.topics.length : 0,
    hasReleases,
    daysSinceLastPush,
    sampledStarDates,
  };
}
