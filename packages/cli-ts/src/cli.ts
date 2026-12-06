#!/usr/bin/env bun
import { fetchRepoTelemetry } from "./github";
import { scoreRepoCredibility, type AuditReport, type RepoTelemetryInput } from "./scorer";

function getFlag(args: string[], name: string): string | undefined {
  const idx = args.indexOf(name);
  if (idx === -1) return undefined;
  return args[idx + 1];
}

function formatMarkdown(report: AuditReport): string {
  const lines = [
    `## GitHub Star Credibility Audit: \`${report.repo}\``,
    "",
    `- Score: \`${report.score}/100\` (Grade \`${report.grade}\`, Verdict: \`${report.verdict}\`)`,
    `- Fork-to-star ratio: \`${report.forkRatioPct}%\` (recommended matched forks gap: \`+${report.recommendedMatchedForks}\`)`,
    `- Watcher ratio: \`${report.watcherRatioPct}%\``,
    `- Peak single-day star share: \`${Math.round(report.peakSingleDayShare * 100)}%\``,
    `- Full web audit & pacing configurator: ${report.webAuditUrl}`,
    `- Credibility methodology: ${report.safetyGuideUrl}`,
  ];
  if (report.flags.length > 0) {
    lines.push("", "### Flags");
    for (const f of report.flags) {
      lines.push(`- [${f.severity.toUpperCase()}] \`${f.code}\`: ${f.message}`);
    }
  }
  if (report.recommendations.length > 0) {
    lines.push("", "### Recommendations");
    for (const r of report.recommendations) {
      lines.push(`- ${r}`);
    }
  }
  return `${lines.join("\n")}\n`;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const asJson = args.includes("--json");
  const asMarkdown = args.includes("--markdown");
  const offlineStars = getFlag(args, "--offline-stars");

  let input: RepoTelemetryInput;
  if (offlineStars !== undefined) {
    input = {
      repo: getFlag(args, "--repo") ?? "offline/simulation",
      stars: Number(offlineStars) || 0,
      forks: Number(getFlag(args, "--offline-forks") ?? "0") || 0,
      watchers: Number(getFlag(args, "--offline-watchers") ?? "0") || 0,
      openIssues: Number(getFlag(args, "--offline-issues") ?? "2") || 0,
      hasLicense: true,
      hasDescription: true,
      topicsCount: 4,
      hasReleases: true,
      daysSinceLastPush: 3,
      overridePeakDayShare: Number(getFlag(args, "--offline-peak-share") ?? "0.18") || 0,
    };
  } else {
    const repoArg = args.find((a) => !a.startsWith("--"));
    if (!repoArg) {
      console.error("Usage: gh-star-audit <owner/repo> [--json|--markdown] | --offline-stars N --offline-forks M");
      process.exit(1);
    }
    input = await fetchRepoTelemetry(repoArg, process.env.GITHUB_TOKEN);
  }

  const report = scoreRepoCredibility(input);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  if (asMarkdown) {
    process.stdout.write(formatMarkdown(report));
    return;
  }

  console.log(`Repo:        ${report.repo}`);
  console.log(`Score:       ${report.score}/100 (Grade ${report.grade} | ${report.verdict})`);
  console.log(`Fork ratio:  ${report.forkRatioPct}% (matched forks gap: +${report.recommendedMatchedForks})`);
  console.log(`Watchers:    ${report.watcherRatioPct}%`);
  console.log(`Peak day:    ${Math.round(report.peakSingleDayShare * 100)}% of sampled stars`);
  for (const f of report.flags) {
    console.log(`  [${f.severity.toUpperCase()}] ${f.code}: ${f.message}`);
  }
  console.log(`Web audit:   ${report.webAuditUrl}`);
}

if (import.meta.main) {
  await main();
}
