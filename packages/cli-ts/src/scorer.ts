export interface RepoTelemetryInput {
  repo: string;
  stars: number;
  forks: number;
  watchers: number;
  openIssues: number;
  hasLicense: boolean;
  hasDescription: boolean;
  topicsCount: number;
  hasReleases: boolean;
  daysSinceLastPush: number;
  sampledStarDates?: string[];
  overridePeakDayShare?: number;
}

export interface AuditFlag {
  code: string;
  severity: "critical" | "warn" | "info";
  message: string;
}

export interface AuditBreakdown {
  forkRatioScore: number;
  engagementScore: number;
  velocitySmoothnessScore: number;
  readinessScore: number;
  proportionalityScore: number;
}

export interface AuditReport {
  repo: string;
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  verdict: "organic_healthy" | "needs_balance" | "high_anomaly_risk";
  forkRatioPct: number;
  watcherRatioPct: number;
  peakSingleDayShare: number;
  recommendedMatchedForks: number;
  breakdown: AuditBreakdown;
  flags: AuditFlag[];
  recommendations: string[];
  webAuditUrl: string;
  safetyGuideUrl: string;
}

export function computePeakDayShare(isoTimestamps: string[]): number {
  if (isoTimestamps.length < 5) return 0;
  const counts = new Map<string, number>();
  for (const ts of isoTimestamps) {
    const day = ts.slice(0, 10);
    if (!day) continue;
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  let maxDay = 0;
  for (const c of counts.values()) {
    if (c > maxDay) maxDay = c;
  }
  return Number((maxDay / isoTimestamps.length).toFixed(3));
}

export function scoreRepoCredibility(input: RepoTelemetryInput): AuditReport {
  const stars = Math.max(0, Math.floor(input.stars));
  const forks = Math.max(0, Math.floor(input.forks));
  const watchers = Math.max(0, Math.floor(input.watchers));
  const openIssues = Math.max(0, Math.floor(input.openIssues));

  const forkRatioPct = stars > 0 ? Number(((forks / stars) * 100).toFixed(2)) : 0;
  const watcherRatioPct = stars > 0 ? Number(((watchers / stars) * 100).toFixed(2)) : 0;
  const peakSingleDayShare =
    typeof input.overridePeakDayShare === "number"
      ? Math.max(0, Math.min(1, Number(input.overridePeakDayShare.toFixed(3))))
      : computePeakDayShare(input.sampledStarDates ?? []);

  const flags: AuditFlag[] = [];
  const recommendations: string[] = [];

  let forkRatioScore = 30;
  if (stars >= 50) {
    if (forkRatioPct < 3) {
      forkRatioScore = 4;
      flags.push({
        code: "critical_fork_skew",
        severity: "critical",
        message: `Fork-to-star ratio is ${forkRatioPct}% (< 3% critical anomaly floor on repos with >= 50 stars).`,
      });
      recommendations.push("Raise fork-to-star ratio above 6% via real contributor templates, starter examples, and matched fork pacing.");
    } else if (forkRatioPct < 6) {
      forkRatioScore = 16;
      flags.push({
        code: "low_fork_ratio",
        severity: "warn",
        message: `Fork-to-star ratio is ${forkRatioPct}% (below the 6% - 15% developer baseline).`,
      });
      recommendations.push("Target 7% - 10% fork ratio before Show HN, Product Hunt, or investor technical review.");
    } else if (forkRatioPct > 45) {
      forkRatioScore = 24;
      flags.push({
        code: "template_heavy_forks",
        severity: "info",
        message: `Fork ratio is ${forkRatioPct}% (typical of starter templates or workshop mirrors).`,
      });
    }
  } else {
    forkRatioScore = 26;
  }

  let engagementScore = 20;
  if (stars >= 100) {
    if (watcherRatioPct < 0.5 && openIssues === 0) {
      engagementScore = 4;
      flags.push({
        code: "silent_header_counters",
        severity: "critical",
        message: `Watchers (${watcherRatioPct}%) and open issues (${openIssues}) are disproportionately flat relative to ${stars} stars.`,
      });
      recommendations.push("Seed real release discussions, roadmap issues, and release watchers alongside star velocity.");
    } else if (watcherRatioPct < 1.0) {
      engagementScore = 12;
      flags.push({
        code: "low_watcher_ratio",
        severity: "warn",
        message: `Watcher ratio is ${watcherRatioPct}% (healthy OSS libraries usually sit >= 1.2%).`,
      });
    }
  }

  let velocitySmoothnessScore = 25;
  if (peakSingleDayShare >= 0.65 && stars >= 80) {
    velocitySmoothnessScore = 5;
    flags.push({
      code: "single_day_velocity_cliff",
      severity: "critical",
      message: `${Math.round(peakSingleDayShare * 100)}% of sampled stars landed inside one 24h window (vertical Star History cliff).`,
    });
    recommendations.push("Avoid single-day star bursts; distribute launch promotion and campaigns across 7 - 21 days.");
  } else if (peakSingleDayShare >= 0.4 && stars >= 80) {
    velocitySmoothnessScore = 15;
    flags.push({
      code: "concentrated_launch_spike",
      severity: "warn",
      message: `${Math.round(peakSingleDayShare * 100)}% of sampled stars clustered on a single UTC day.`,
    });
  }

  let readinessScore = 0;
  if (input.hasLicense) readinessScore += 3;
  else flags.push({ code: "missing_license", severity: "warn", message: "No OSI license detected." });
  if (input.hasDescription) readinessScore += 3;
  if (input.topicsCount >= 3) readinessScore += 3;
  else recommendations.push("Add at least 4 GitHub topics so GitHub Search and directory crawlers index the repo.");
  if (input.hasReleases) readinessScore += 3;
  else recommendations.push("Publish a tagged Release with changelog notes before launch outreach.");
  if (input.daysSinceLastPush <= 90) readinessScore += 3;
  else flags.push({ code: "stale_commits", severity: "warn", message: `Last push was ${input.daysSinceLastPush} days ago (> 90d staleness window).` });

  let proportionalityScore = 10;
  if (stars >= 200 && forks < 8 && watchers < 5) {
    proportionalityScore = 0;
    flags.push({
      code: "hollow_social_proof",
      severity: "critical",
      message: "High star count paired with near-zero forks and watchers fails basic manual diligence.",
    });
  } else if (stars >= 100 && forks < 5) {
    proportionalityScore = 4;
  }

  const score = Math.max(
    0,
    Math.min(
      100,
      forkRatioScore + engagementScore + velocitySmoothnessScore + readinessScore + proportionalityScore,
    ),
  );

  const grade: AuditReport["grade"] =
    score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";
  const verdict: AuditReport["verdict"] =
    score >= 75 ? "organic_healthy" : score >= 50 ? "needs_balance" : "high_anomaly_risk";

  const targetForks = Math.ceil(stars * 0.08);
  const recommendedMatchedForks = Math.max(0, targetForks - forks);

  const encodedRepo = input.repo && input.repo.includes("/") ? `?repo=${encodeURIComponent(input.repo)}` : "";

  return {
    repo: input.repo || "offline/simulation",
    score,
    grade,
    verdict,
    forkRatioPct,
    watcherRatioPct,
    peakSingleDayShare,
    recommendedMatchedForks,
    breakdown: {
      forkRatioScore,
      engagementScore,
      velocitySmoothnessScore,
      readinessScore,
      proportionalityScore,
    },
    flags,
    recommendations,
    webAuditUrl: `https://gitstar.dev/audit${encodedRepo}`,
    safetyGuideUrl: "https://gitstar.dev/is-buying-github-stars-safe",
  };
}
