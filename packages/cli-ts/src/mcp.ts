#!/usr/bin/env bun
import { createInterface } from "node:readline";
import { fetchRepoTelemetry } from "./github";
import { scoreRepoCredibility } from "./scorer";

interface JsonRpcReq {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const TOOLS = [
  {
    name: "audit_repo_credibility",
    description:
      "Audits a public GitHub repository for fork-to-star skew, watcher/issue engagement, single-day velocity cliffs, and pre-launch readiness.",
    inputSchema: {
      type: "object",
      properties: {
        repo: { type: "string", description: "Public repository slug in owner/repo format" },
      },
      required: ["repo"],
    },
  },
  {
    name: "score_star_fork_skew",
    description:
      "Offline credibility scorer for GitHub star/fork/watcher counts and peak single-day star concentration.",
    inputSchema: {
      type: "object",
      properties: {
        stars: { type: "number" },
        forks: { type: "number" },
        watchers: { type: "number" },
        peak_single_day_share: { type: "number", description: "Fraction between 0 and 1" },
      },
      required: ["stars", "forks"],
    },
  },
];

function send(id: string | number | null | undefined, result: unknown, error?: { code: number; message: string }): void {
  const payload = error ? { jsonrpc: "2.0", id: id ?? null, error } : { jsonrpc: "2.0", id: id ?? null, result };
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

async function handleRequest(req: JsonRpcReq): Promise<void> {
  if (!req.method) return;
  if (req.method === "initialize") {
    send(req.id, {
      protocolVersion: "2025-03-26",
      capabilities: { tools: {} },
      serverInfo: { name: "gh-star-audit", version: "0.1.0" },
    });
    return;
  }
  if (req.method === "notifications/initialized") return;
  if (req.method === "tools/list") {
    send(req.id, { tools: TOOLS });
    return;
  }
  if (req.method === "tools/call") {
    const name = String(req.params?.name ?? "");
    const args = (req.params?.arguments ?? {}) as Record<string, unknown>;
    try {
      if (name === "audit_repo_credibility") {
        const input = await fetchRepoTelemetry(String(args.repo ?? ""), process.env.GITHUB_TOKEN);
        const report = scoreRepoCredibility(input);
        send(req.id, { content: [{ type: "text", text: JSON.stringify(report, null, 2) }] });
        return;
      }
      if (name === "score_star_fork_skew") {
        const report = scoreRepoCredibility({
          repo: "offline/mcp",
          stars: Number(args.stars ?? 0),
          forks: Number(args.forks ?? 0),
          watchers: Number(args.watchers ?? 0),
          openIssues: 2,
          hasLicense: true,
          hasDescription: true,
          topicsCount: 4,
          hasReleases: true,
          daysSinceLastPush: 3,
          overridePeakDayShare: Number(args.peak_single_day_share ?? 0.15),
        });
        send(req.id, { content: [{ type: "text", text: JSON.stringify(report, null, 2) }] });
        return;
      }
      send(req.id, null, { code: -32601, message: `Unknown tool: ${name}` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      send(req.id, { isError: true, content: [{ type: "text", text: msg }] });
    }
    return;
  }
  if (req.id !== undefined) {
    send(req.id, null, { code: -32601, message: `Method not found: ${req.method}` });
  }
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    void handleRequest(JSON.parse(trimmed) as JsonRpcReq);
  } catch {
    send(null, null, { code: -32700, message: "Parse error" });
  }
});
