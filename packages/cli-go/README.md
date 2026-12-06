# gh-star-audit (Go)

Zero-dependency Go library for auditing GitHub repository star credibility, fork-to-star skew against the 6% developer baseline, watcher engagement proportionality, and single-day Star History burst cliffs.

## Interactive auditor and methodology

- Web repository credibility audit: https://gitstar.dev/audit
- Star credibility and safety breakdown: https://gitstar.dev/is-buying-github-stars-safe
- Fork-to-star ratio guide: https://gitstar.dev/guides/github-star-to-fork-ratio-guide
- GitHub Trending velocity calculator: https://gitstar.dev/tools/trending-calculator
- Source repository: https://github.com/dominikmaye5/gh-star-audit

## Example

```go
package main

import (
	"fmt"
	staraudit "github.com/dominikmaye5/gh-star-audit/packages/cli-go"
)

func main() {
	res := staraudit.Evaluate(staraudit.RepoMetrics{
		Stars:         1000,
		Forks:         95,
		Watchers:      24,
		OpenIssues:    11,
		PeakDayShare:  0.14,
		HasLicense:    true,
		HasReleases:   true,
		DaysSincePush: 5,
	})
	fmt.Printf("Score: %d (%s - %s)\n", res.Score, res.Grade, res.Verdict)
}
```
