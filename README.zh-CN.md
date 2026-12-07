# GitHub 仓库星标可信度与 Fork 比例审计工具（`gh-star-audit`）

零第三方依赖的 MIT 开源 CLI、GitHub Action、Go 库与只读 MCP Server，用于评估公开 GitHub 仓库的 Star 真实度、Fork/Star 比例健康度、单日暴涨断崖风险以及发版前（Show HN / Product Hunt / 投资人技术尽调 / 企业选型）的仓库可信度。

- 在线浏览器审计工具：https://gitstar.dev/tools/star-audit
- Cloudflare Pages 审计镜像：https://gh-star-audit.pages.dev/
- GitHub Pages 审计镜像：https://dominikmaye5.github.io/gh-star-audit/
- 开源评分规则 Gist：https://gist.github.com/nils-w75/9c1e344cd0c1147bbb8d32c20a157e86
- 在线仓库配置与风险评估：https://gitstar.dev/audit
- Star 安全性与风控说明：https://gitstar.dev/is-buying-github-stars-safe
- GitHub Trending 语言分榜增速计算器：https://gitstar.dev/tools/trending-calculator
- 中文发布指南：https://gitstar.dev/zh/github-trending-service

## 5 项核心审计维度（0 - 100 分）

- Fork / Star 比例（30 分）：常规开源仓库健康区间为 6% - 18%，低于 6% 触发预警，低于 3% 判定严重失衡。
- Watcher 与 Issue 活跃度（20 分）：检测高 Star 背后是否缺乏真实关注者与议题互动。
- Star 增速曲线平滑度（25 分）：抽样近期 `starred_at` 时间戳，识别 24 小时内占比超 65% 的异常垂直尖峰。
- 开源元数据与发版活跃度（15 分）：检查开源协议、Topics、Release 标签及近 90 天提交活跃度。
- 顶部计数器比例均衡性（10 分）：综合校验 Stars / Forks / Watchers 是否匹配正常开发者采用曲线。

## 快速开始

```sh
bun run packages/cli-ts/src/cli.ts oven-sh/bun
bun run packages/cli-ts/src/cli.ts --offline-stars 800 --offline-forks 18 --offline-watchers 5 --offline-peak-share 0.70
bun run packages/cli-ts/src/mcp.ts
```
