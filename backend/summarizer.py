import os
from pathlib import Path
from google import genai
from dotenv import load_dotenv

load_dotenv(dotenv_path=Path(__file__).resolve().parent.parent / ".env")

client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
MODEL = "gemini-2.5-flash"  # fast + free-tier friendly

def summarize_function(name, code):
    prompt = f"""You are explaining code to a new engineer joining the project.
Function name: {name}

Code:
{code}

In 2-3 plain-English sentences, explain what this function does. Be concise, no preamble."""

    response = client.models.generate_content(model=MODEL, contents=prompt)
    return response.text.strip()

def answer_question(question, relevant_functions):
    """
    relevant_functions: list of dicts with name, file, code (the most relevant
    functions to include as context, chosen by the caller)
    """
    context = "\n\n".join(
        f"### {fn['name']} ({fn['file']})\n{fn['code']}" for fn in relevant_functions
    )
    prompt = f"""You are a codebase assistant. Use the following code context to answer the question.
If the answer isn't in the context, say so honestly.

CONTEXT:
{context}

QUESTION: {question}

Answer concisely, referencing specific function names where relevant."""

    response = client.models.generate_content(model=MODEL, contents=prompt)
    return response.text.strip()

def find_relevant_functions(question, all_functions, top_k=5):
    """
    Very simple keyword-based relevance (no embeddings needed for a first version).
    Scores functions by how many question words appear in their name or code.
    """
    question_words = set(question.lower().split())
    scored = []
    for fn in all_functions:
        text = (fn["name"] + " " + fn["code"]).lower()
        score = sum(1 for w in question_words if w in text)
        scored.append((score, fn))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [fn for score, fn in scored[:top_k] if score > 0] or [fn for _, fn in scored[:top_k]]


def generate_code_tour(entry_point_functions, all_functions_by_id, max_stops=6):
    """
    Builds a guided walkthrough starting from entry points, following the call graph.
    Returns a list of {name, file, code, explanation} stops in a sensible order.
    """
    if not entry_point_functions:
        return []

    stops = []
    visited = set()

    def visit(fn, depth=0):
        if fn["id"] in visited or len(stops) >= max_stops or depth > 3:
            return
        visited.add(fn["id"])
        stops.append(fn)
        for called_id in fn.get("resolved_calls", [])[:2]:  # follow up to 2 calls per stop
            if called_id in all_functions_by_id and len(stops) < max_stops:
                visit(all_functions_by_id[called_id], depth + 1)

    for entry_fn in entry_point_functions[:2]:  # start from up to 2 entry points
        visit(entry_fn)

    tour_context = "\n\n".join(
        f"### Stop {i+1}: {fn['name']} ({fn['file']})\n{fn['code']}" for i, fn in enumerate(stops)
    )
    prompt = f"""You are giving a guided tour of a codebase to a new developer.
Here are the stops on the tour, in order, following the actual call flow:

{tour_context}

For each stop, write 1-2 sentences explaining what happens there and why it matters
in the context of the overall flow. Format as a numbered list matching the stop numbers."""

    response = client.models.generate_content(model=MODEL, contents=prompt)
    explanation_text = response.text.strip()

    return {"stops": [{"name": fn["name"], "file": fn["file"], "line": fn["line"]} for fn in stops],
            "narrative": explanation_text}


def generate_readme(repo_name, functions, health_score):
    """Generates a README.md draft summarizing the repo's structure, using existing summaries."""
    function_list = "\n".join(f"- {fn['name']} ({fn['file']})" for fn in functions[:40])
    prompt = f"""Generate a professional README.md for a code repository called "{repo_name}".

It has {len(functions)} functions across its codebase. A heuristic health score gave it {health_score['score']}/100
based on: {health_score['breakdown']}.

Here are some of the functions found:
{function_list}

Write a README with: a project title, a brief description inferred from the function names,
a "Structure" section listing key components, and a "Notes" section mentioning the health score.
Keep it concise and in proper Markdown format. Do not invent features you cannot infer from the function names."""

    response = client.models.generate_content(model=MODEL, contents=prompt)
    return response.text.strip()