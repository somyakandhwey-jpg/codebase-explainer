import os
from google import genai
from dotenv import load_dotenv

load_dotenv()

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