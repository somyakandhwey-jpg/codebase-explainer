import os
import tree_sitter_python as tspython
from tree_sitter import Language, Parser

PY_LANGUAGE = Language(tspython.language())
parser = Parser(PY_LANGUAGE)

BUILTINS = {
    "print", "len", "range", "str", "int", "float", "list", "dict", "set",
    "tuple", "open", "get", "append", "join", "format", "isinstance",
    "super", "enumerate", "zip", "map", "filter", "sorted", "sum", "min", "max",
}

def get_text(node, source):
    return source[node.start_byte:node.end_byte].decode("utf-8")

def find_python_files(repo_path):
    py_files = []
    for root, dirs, files in os.walk(repo_path):
        dirs[:] = [d for d in dirs if d not in (".git", "venv", "__pycache__", "node_modules", ".venv")]
        for f in files:
            if f.endswith(".py"):
                py_files.append(os.path.join(root, f))
    return py_files

def extract_from_file(file_path):
    with open(file_path, "rb") as f:
        source = f.read()

    tree = parser.parse(source)
    root = tree.root_node
    results = []

    def find_calls_inside(node):
        calls = []
        def walk(n):
            if n.type == "call":
                func_node = n.child_by_field_name("function")
                if func_node:
                    if func_node.type == "identifier":
                        calls.append(get_text(func_node, source))
                    elif func_node.type == "attribute":
                        attr_node = func_node.child_by_field_name("attribute")
                        if attr_node:
                            calls.append(get_text(attr_node, source))
            for child in n.children:
                walk(child)
        walk(node)
        return calls

    def get_source_snippet(node):
        return get_text(node, source)

    def walk(node, class_context=None):
        if node.type == "function_definition":
            name_node = node.child_by_field_name("name")
            body_node = node.child_by_field_name("body")
            name = get_text(name_node, source)
            full_name = f"{class_context}.{name}" if class_context else name
            calls = find_calls_inside(body_node) if body_node else []
            calls = [c for c in calls if c not in BUILTINS]
            results.append({
                "id": f"{file_path}::{full_name}",
                "name": full_name,
                "file": file_path,
                "line": node.start_point[0] + 1,
                "calls": calls,
                "code": get_source_snippet(node),
            })

        if node.type == "class_definition":
            name_node = node.child_by_field_name("name")
            class_name = get_text(name_node, source)
            for child in node.children:
                walk(child, class_context=class_name)
            return

        for child in node.children:
            walk(child, class_context)

    walk(root)
    return results

def parse_repo(repo_path):
    """Returns list of all functions/methods found across the repo, with resolved call edges."""
    all_functions = []
    for file_path in find_python_files(repo_path):
        all_functions.extend(extract_from_file(file_path))

    # build a lookup: simple name -> full id(s), so we can resolve calls
    name_to_ids = {}
    for fn in all_functions:
        simple_name = fn["name"].split(".")[-1]
        name_to_ids.setdefault(simple_name, []).append(fn["id"])

    # resolve each call to actual function id(s) if we recognize it
    for fn in all_functions:
        resolved = []
        for call_name in fn["calls"]:
            if call_name in name_to_ids:
                resolved.extend(name_to_ids[call_name])
        fn["resolved_calls"] = list(set(resolved))

    return all_functions