from dotenv import load_dotenv
from analyzer.ai_analyzer import review_code
from analyzer.static_analyzer import analyze_python

load_dotenv()

code = """
def calculate(a, b):
    return eval(input())
"""

findings = analyze_python(code)

result = review_code(
    code,
    "python",
    findings
)

print("AI CODE REVIEW")
print(result["overview"])

print("\nQUALITY SCORE")
print(result["quality_score"])

print("\nFINDINGS")
for finding in result["findings"]:
    print(finding)