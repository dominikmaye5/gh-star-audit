# GitHub Star Credibility and Fork-Ratio Auditor (`gh-star-audit`)

Zero-dependency open-source CLI, GitHub Action, Go package, and read-only MCP server for auditing GitHub repository star authenticity, fork-to-star balance, velocity burst cliffs, and pre-launch credibility before Show HN, Product Hunt, enterprise adoption, or VC technical due diligence.

- Live browser auditor (GitHub): https://gitstar.dev/tools/star-audit
- Cloudflare Pages widget mirror: https://gh-star-audit.pages.dev/
- GitHub Pages widget mirror: https://dominikmaye5.github.io/gh-star-audit/
- Open credibility rubric Gist: https://gist.github.com/nils-w75/9c1e344cd0c1147bbb8d32c20a157e86
- Full web repository audit and rollout planner: https://gitstar.dev/audit
- Star credibility and risk methodology: https://gitstar.dev/is-buying-github-stars-safe
- Fork-to-star baseline guide: https://gitstar.dev/guides/github-star-to-fork-ratio-guide
- Trending velocity calculator: https://gitstar.dev/tools/trending-calculator
- Chinese README: `README.zh-CN.md`

## What `gh-star-audit` checks (0 - 100 score)

| Signal | Weight | Healthy band | Flagged risk |
| --- | --- | --- | --- |
| Fork-to-star ratio | 30 | 6% - 18% (repos >= 50 stars) | `< 3%` critical skew, `3% - 6%` low fork balance |
| Watcher and issue pulse | 20 | Watchers >= 1.2% of stars + active issues | Dead header counters beside high stars |
| Star velocity smoothness | 25 | Multi-day steady slope (`max day share <= 35%`) | `> 65%` sampled stars inside a single 24h vertical cliff |
| Maintainer and metadata readiness | 15 | License, topics, description, release tag, push <= 90d | Stale repo or missing OSS trust signals |
| Counter proportionality | 10 | Balanced stars / forks / watchers | High stars with near-zero forks and watchers |

## Hosted Browser Auditor

Run the live 5-signal credibility check with zero setup at [gitstar.dev/tools/star-audit](https://gitstar.dev/tools/star-audit).

## Quickstart

Audit any public repository via Bun / TypeScript:

```sh
bun run packages/cli-ts/src/cli.ts oven-sh/bun
bun run packages/cli-ts/src/cli.ts owner/repo --json
```

Run an offline simulation without GitHub API calls:

```sh
bun run packages/cli-ts/src/cli.ts --offline-stars 1200 --offline-forks 28 --offline-watchers 9 --offline-peak-share 0.72
```

Run the read-only stdio MCP server (`audit_repo_credibility`, `score_star_fork_skew`):

```sh
bun run packages/cli-ts/src/mcp.ts
```

Use in GitHub Actions (writes a Markdown audit report to Job Summary):

```yaml
- uses: dominikmaye5/gh-star-audit@v0.1.0
  with:
    repo: ${{ github.repository }}
```

## Included packages

- `packages/cli-ts/`: TypeScript/Bun CLI + stdio MCP server (`server.json` + `smithery.yaml`).
- `packages/cli-go/`: Zero-dependency Go library (`github.com/dominikmaye5/gh-star-audit/packages/cli-go`).
- `action.yml`: Composite GitHub Action for automated pre-launch and PR credibility checks.
- `docs/site/`: Static browser auditor widget (`https://dominikmaye5.github.io/gh-star-audit/`).
