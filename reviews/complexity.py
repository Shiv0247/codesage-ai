import ast


def analyze_complexity(source_code):
    """
    Analyze basic Python code complexity.
    """

    try:
        tree = ast.parse(source_code)
    except SyntaxError as error:
        return {
            "success": False,
            "error": str(error)
        }

    functions = 0
    classes = 0
    branches = 0
    loops = 0

    for node in ast.walk(tree):

        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            functions += 1

        elif isinstance(node, ast.ClassDef):
            classes += 1

        elif isinstance(node, (ast.If, ast.IfExp)):
            branches += 1

        elif isinstance(node, (ast.For, ast.AsyncFor, ast.While)):
            loops += 1

        elif isinstance(node, (ast.Try,)):
            branches += len(node.handlers)

        elif isinstance(node, (ast.BoolOp,)):
            branches += max(0, len(node.values) - 1)

    lines = source_code.splitlines()

    total_lines = len(lines)
    code_lines = sum(
        1 for line in lines
        if line.strip() and not line.strip().startswith("#")
    )

    estimated_complexity = 1 + branches + loops

    if estimated_complexity <= 5:
        rating = "Low"
    elif estimated_complexity <= 10:
        rating = "Medium"
    else:
        rating = "High"

    return {
        "success": True,
        "total_lines": total_lines,
        "code_lines": code_lines,
        "functions": functions,
        "classes": classes,
        "branches": branches,
        "loops": loops,
        "estimated_complexity": estimated_complexity,
        "complexity_rating": rating
    }
