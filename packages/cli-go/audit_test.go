package staraudit

import "testing"

func TestEvaluateHealthyRepo(t *testing.T) {
	res := Evaluate(RepoMetrics{
		Stars:         1000,
		Forks:         95,
		Watchers:      24,
		OpenIssues:    11,
		PeakDayShare:  0.14,
		HasLicense:    true,
		HasReleases:   true,
		DaysSincePush: 5,
	})
	if res.Grade != "A" || res.Verdict != "organic_healthy" {
		t.Fatalf("expected A / organic_healthy, got %+v", res)
	}
}

func TestEvaluateHollowSkewedRepo(t *testing.T) {
	res := Evaluate(RepoMetrics{
		Stars:         1200,
		Forks:         5,
		Watchers:      2,
		OpenIssues:    0,
		PeakDayShare:  0.78,
		HasLicense:    false,
		HasReleases:   false,
		DaysSincePush: 150,
	})
	if res.Grade != "F" || res.Verdict != "high_anomaly_risk" {
		t.Fatalf("expected F / high_anomaly_risk, got %+v", res)
	}
	if res.RecommendedForksDelta != 91 {
		t.Fatalf("expected fork delta 91, got %d", res.RecommendedForksDelta)
	}
}
