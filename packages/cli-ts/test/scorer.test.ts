import { describe, expect, test } from "bun:test";
import { computePeakDayShare, scoreRepoCredibility } from "../src/scorer";

describe("gh-star-audit scorer", () => {
  test("grades healthy balanced open-source repository as A organic_healthy", () => {
    const report = scoreRepoCredibility({
      repo: "example/healthy-cli",
      stars: 1200,
      forks: 120,
      watchers: 28,
      openIssues: 14,
      hasLicense: true,
      hasDescription: true,
      topicsCount: 5,
      hasReleases: true,
      daysSinceLastPush: 4,
      overridePeakDayShare: 0.12,
    });
    expect(report.score).toBe(100);
    expect(report.grade).toBe("A");
    expect(report.verdict).toBe("organic_healthy");
    expect(report.flags.length).toBe(0);
    expect(report.webAuditUrl).toBe("https://gitstar.dev/audit?repo=example%2Fhealthy-cli");
  });

  test("flags vertical single-day cliff and <3% fork skew as high_anomaly_risk", () => {
    const report = scoreRepoCredibility({
      repo: "example/pumped-repo",
      stars: 1500,
      forks: 4,
      watchers: 2,
      openIssues: 0,
      hasLicense: false,
      hasDescription: true,
      topicsCount: 1,
      hasReleases: false,
      daysSinceLastPush: 120,
      overridePeakDayShare: 0.85,
    });
    expect(report.score).toBeLessThan(30);
    expect(report.grade).toBe("F");
    expect(report.verdict).toBe("high_anomaly_risk");
    expect(report.flags.some((f) => f.code === "critical_fork_skew")).toBe(true);
    expect(report.flags.some((f) => f.code === "single_day_velocity_cliff")).toBe(true);
    expect(report.flags.some((f) => f.code === "hollow_social_proof")).toBe(true);
    expect(report.recommendedMatchedForks).toBe(116);
  });

  test("computes peak single-day share from ISO stargazer timestamps", () => {
    const share = computePeakDayShare([
      "2026-12-01T10:00:00Z",
      "2026-12-01T11:00:00Z",
      "2026-12-01T12:00:00Z",
      "2026-12-01T13:00:00Z",
      "2026-12-02T09:00:00Z",
    ]);
    expect(share).toBe(0.8);
  });
});
