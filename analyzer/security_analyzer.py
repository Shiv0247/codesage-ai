from analyzer.static_analyzer import analyze_python


def analyze_security(source_code, language):

    if language.lower() == "python":
        findings = analyze_python(source_code)

        return [
            finding for finding in findings
            if finding["category"] == "security"
        ]

    return []