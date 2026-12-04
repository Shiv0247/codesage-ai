def calculate_quality_score(findings):

    score = 100

    deductions = {
        "critical": 25,
        "high": 15,
        "medium": 8,
        "low": 3
    }

    for finding in findings:
        severity = finding.get("severity", "low").lower()
        score -= deductions.get(severity, 0)

    return max(0, min(100, score))