package staraudit

import "math"

type RepoMetrics struct {
	Stars            int
	Forks            int
	Watchers         int
	OpenIssues       int
	PeakDayShare     float64
	HasLicense       bool
	HasReleases      bool
	DaysSincePush    int
}

type AuditSummary struct {
	Score                 int
	Grade                 string
	Verdict               string
	ForkRatioPct          float64
	WatcherRatioPct       float64
	RecommendedForksDelta int
}

func Evaluate(m RepoMetrics) AuditSummary {
	stars := m.Stars
	if stars < 0 {
		stars = 0
	}
	forks := m.Forks
	if forks < 0 {
		forks = 0
	}
	watchers := m.Watchers
	if watchers < 0 {
		watchers = 0
	}

	forkPct := 0.0
	watcherPct := 0.0
	if stars > 0 {
		forkPct = math.Round((float64(forks)/float64(stars))*10000) / 100
		watcherPct = math.Round((float64(watchers)/float64(stars))*10000) / 100
	}

	score := 100
	if stars >= 50 {
		if forkPct < 3.0 {
			score -= 26
		} else if forkPct < 6.0 {
			score -= 14
		}
	}
	if stars >= 100 && watcherPct < 0.5 && m.OpenIssues == 0 {
		score -= 16
	} else if stars >= 100 && watcherPct < 1.0 {
		score -= 8
	}
	if stars >= 80 && m.PeakDayShare >= 0.65 {
		score -= 20
	} else if stars >= 80 && m.PeakDayShare >= 0.40 {
		score -= 10
	}
	if !m.HasLicense {
		score -= 5
	}
	if !m.HasReleases {
		score -= 5
	}
	if m.DaysSincePush > 90 {
		score -= 5
	}
	if stars >= 200 && forks < 8 && watchers < 5 {
		score -= 10
	}
	if score < 0 {
		score = 0
	}

	grade := "F"
	switch {
	case score >= 85:
		grade = "A"
	case score >= 70:
		grade = "B"
	case score >= 55:
		grade = "C"
	case score >= 40:
		grade = "D"
	}

	verdict := "high_anomaly_risk"
	if score >= 75 {
		verdict = "organic_healthy"
	} else if score >= 50 {
		verdict = "needs_balance"
	}

	targetForks := int(math.Ceil(float64(stars) * 0.08))
	delta := targetForks - forks
	if delta < 0 {
		delta = 0
	}

	return AuditSummary{
		Score:                 score,
		Grade:                 grade,
		Verdict:               verdict,
		ForkRatioPct:          forkPct,
		WatcherRatioPct:       watcherPct,
		RecommendedForksDelta: delta,
	}
}
