import shutil
import tempfile
import subprocess
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from parser import parse_repo
from graph_builder import build_graph
from summarizer import summarize_function, answer_question, find_relevant_functions

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# in-memory store: last-analyzed repo's data (fine for a hackathon/demo scale project)
STATE = {"functions": [], "graph": None}


class RepoRequest(BaseModel):
    github_url: str


class QuestionRequest(BaseModel):
    question: str


@app.post("/analyze")
def analyze_repo(req: RepoRequest):
    tmp_dir = tempfile.mkdtemp()
    try:
        subprocess.run(
            ["git", "clone", "--depth", "1", req.github_url, tmp_dir],
            check=True, capture_output=True, timeout=60,
        )
        functions = parse_repo(tmp_dir)
        graph = build_graph(functions)

        STATE["functions"] = functions
        STATE["graph"] = graph

        return {"graph": graph, "function_count": len(functions)}
    except subprocess.CalledProcessError as e:
        return {"error": f"Failed to clone repo: {e.stderr.decode() if e.stderr else str(e)}"}
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


@app.get("/summarize/{function_id:path}")
def summarize(function_id: str):
    fn = next((f for f in STATE["functions"] if f["id"] == function_id), None)
    if not fn:
        return {"error": "Function not found. Analyze a repo first."}
    summary = summarize_function(fn["name"], fn["code"])
    return {"name": fn["name"], "summary": summary}


@app.post("/ask")
def ask(req: QuestionRequest):
    if not STATE["functions"]:
        return {"error": "Analyze a repo first."}
    relevant = find_relevant_functions(req.question, STATE["functions"])
    answer = answer_question(req.question, relevant)
    return {"answer": answer, "sources": [f["name"] for f in relevant]}


@app.get("/")
def root():
    return {"status": "running"}