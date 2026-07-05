def build_graph(functions):
    """
    Takes the list from parse_repo() and returns a graph:
    { nodes: [{id, label, file, line}], edges: [{source, target}] }
    """
    nodes = []
    edges = []

    for fn in functions:
        nodes.append({
            "id": fn["id"],
            "label": fn["name"],
            "file": fn["file"],
            "line": fn["line"],
        })
        for target_id in fn["resolved_calls"]:
            edges.append({
                "source": fn["id"],
                "target": target_id,
            })

    return {"nodes": nodes, "edges": edges}