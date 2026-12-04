from static_analyzer import analyze_python

sample_code = """
password = "admin123"

result = eval(input("Enter expression:"))

print(result)
"""

findings = analyze_python(sample_code)

for finding in findings:
    print(finding)