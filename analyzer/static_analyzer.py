
import ast


class CodeAnalyzer(ast.NodeVisitor):

    def __init__(self):
        self.findings = []

    def add_finding(
        self,
        category,
        severity,
        node,
        description,
        suggestion
    ):
        self.findings.append({
            "category": category,
            "severity": severity,
            "line_number": getattr(node, "lineno", None),
            "description": description,
            "suggestion": suggestion
        })

    def visit_Call(self, node):

        # Detect eval()
        if isinstance(node.func, ast.Name):

            if node.func.id == "eval":
                self.add_finding(
                    "security",
                    "high",
                    node,
                    "Potentially unsafe eval() usage.",
                    "Avoid evaluating untrusted input."
                )

            elif node.func.id == "exec":
                self.add_finding(
                    "security",
                    "high",
                    node,
                    "Dynamic code execution using exec().",
                    "Avoid executing dynamically generated code."
                )

        # Detect shell=True
        if isinstance(node.func, ast.Attribute):

            if node.func.attr in ["run", "Popen", "call"]:
                for keyword in node.keywords:
                    if keyword.arg == "shell":
                        if isinstance(keyword.value, ast.Constant):
                            if keyword.value.value is True:
                                self.add_finding(
                                    "security",
                                    "high",
                                    node,
                                    "Subprocess uses shell=True.",
                                    "Avoid shell execution with untrusted input."
                                )

        self.generic_visit(node)


def analyze_python(source_code):

    try:
        tree = ast.parse(source_code)

    except SyntaxError as error:
        return [{
            "category": "bug",
            "severity": "high",
            "line_number": error.lineno,
            "description": error.msg,
            "suggestion": "Fix the Python syntax error."
        }]

    analyzer = CodeAnalyzer()
    analyzer.visit(tree)

    return analyzer.findings
