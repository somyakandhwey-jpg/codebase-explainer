"""
Code intelligence analytics, all computed from the same function list
that parse_repo() already produces. No new external dependencies needed.
"""


def compute_complexity(fn):
    """
    Simple, honest heuristic (not a real cyclomatic complexity parser):
    based on code length + number of calls made. Good enough for a heatmap,
    and easy to explain as "a heuristic, not a formal complexity analysis."
    """
    code_lines = fn["code"].count("\n") + 1
    call_count = len(fn.get("calls", []))
    return code_lines + (call_count * 2)


def build_call_index(functions):
    """id -> function, and id -> set of ids that call it (reverse edges)."""
    by_id = {fn["id"]: fn for fn in functions}
    incoming = {fn["id"]: set() for fn in functions}
    for fn in functions:
        for target_id in fn.get("resolved_calls", []):
            if target_id in incoming:
                incoming[target_id].add(fn["id"])
    return by_id, incoming


def find_dead_code(functions):
    """Functions nobody calls. Note: misses dynamic dispatch / entry points by design."""
    _, incoming = build_call_index(functions)
    dead = []
    for fn in functions:
        if len(incoming[fn["id"]]) == 0:
            dead.append(fn)
    return dead


def find_entry_points(functions):
    """
    Functions with no incoming calls but that call other functions themselves
    (heuristic for "this is where execution starts", e.g. main(), route handlers).
    """
    _, incoming = build_call_index(functions)
    entry_points = []
    for fn in functions:
        if len(incoming[fn["id"]]) == 0 and len(fn.get("resolved_calls", [])) > 0:
            entry_points.append(fn)
    return entry_points


def find_circular_dependencies(functions):
    """
    Classic DFS cycle detection on the call graph.
    Returns a list of cycles, each a list of function names in the cycle.
    """
    by_id, _ = build_call_index(functions)
    graph = {fn["id"]: fn.get("resolved_calls", []) for fn in functions}

    visited = set()
    rec_stack = set()
    cycles = []

    def dfs(node_id, path):
        visited.add(node_id)
        rec_stack.add(node_id)
        path.append(node_id)

        for neighbor in graph.get(node_id, []):
            if neighbor not in visited:
                dfs(neighbor, path)
            elif neighbor in rec_stack:
                # found a cycle - extract it from the path
                cycle_start = path.index(neighbor)
                cycle = path[cycle_start:] + [neighbor]
                cycles.append([by_id[nid]["name"] for nid in cycle if nid in by_id])

        path.pop()
        rec_stack.remove(node_id)

    for fn in functions:
        if fn["id"] not in visited:
            dfs(fn["id"], [])

    return cycles


def most_called_functions(functions, top_k=10):
    _, incoming = build_call_index(functions)
    ranked = sorted(functions, key=lambda fn: len(incoming[fn["id"]]), reverse=True)
    return [
        {"name": fn["name"], "file": fn["file"], "called_by_count": len(incoming[fn["id"]])}
        for fn in ranked[:top_k]
        if len(incoming[fn["id"]]) > 0
    ]


def largest_functions(functions, top_k=10):
    ranked = sorted(functions, key=lambda fn: fn["code"].count("\n"), reverse=True)
    return [
        {"name": fn["name"], "file": fn["file"], "line_count": fn["code"].count("\n") + 1}
        for fn in ranked[:top_k]
    ]


def compute_health_score(functions):
    """
    A simple, clearly-heuristic 0-100 score. Documented as heuristic, not
    a validated software-engineering metric, to be upfront about its limits.
    """
    if not functions:
        return {"score": 0, "breakdown": {}}

    total = len(functions)
    dead = len(find_dead_code(functions))
    cycles = len(find_circular_dependencies(functions))
    avg_complexity = sum(compute_complexity(fn) for fn in functions) / total

    dead_penalty = min(30, (dead / total) * 100 * 0.3)
    cycle_penalty = min(30, cycles * 10)
    complexity_penalty = min(20, max(0, (avg_complexity - 15) * 1.5))

    score = max(0, 100 - dead_penalty - cycle_penalty - complexity_penalty)

    return {
        "score": round(score, 1),
        "breakdown": {
            "total_functions": total,
            "dead_code_count": dead,
            "circular_dependencies": cycles,
            "avg_complexity": round(avg_complexity, 1),
        },
    }


def build_analytics(functions):
    """Single entry point - returns everything the frontend needs for the analytics panel."""
    return {
        "complexity_map": {fn["id"]: compute_complexity(fn) for fn in functions},
        "dead_code": [{"name": fn["name"], "file": fn["file"], "id": fn["id"]} for fn in find_dead_code(functions)],
        "entry_points": [{"name": fn["name"], "file": fn["file"], "id": fn["id"]} for fn in find_entry_points(functions)],
        "circular_dependencies": find_circular_dependencies(functions),
        "most_called": most_called_functions(functions),
        "largest_functions": largest_functions(functions),
        "health_score": compute_health_score(functions),
    }