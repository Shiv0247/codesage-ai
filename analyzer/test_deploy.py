
from analyzer.ai_analyzer import review_code
from analyzer.static_analyzer import analyze_python

sample_code = """
def calculate_total(price, quantity):
    result = eval(input())
    return price * quantity + result
"""

# First run static analysis
findings = analyze_python(sample_code)

print("STATIC ANALYSIS")
print(findings)

# Then run GLM AI review
result = review_code(
    source_code=sample_code,
    language="python",
    static_findings=findings
)

print("\nCODESAGE AI REVIEW")
print("Overview:", result["overview"])
print("Quality Score:", result["quality_score"])

print("\nFINDINGS")
for finding in result["findings"]:
    print(finding)

print("\nIMPROVEMENT SUGGESTIONS")
for suggestion in result["suggestions"]:
    print(suggestion)
