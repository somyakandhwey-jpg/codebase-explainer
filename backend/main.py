import shutil
import tempfile
import subprocess

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr

from parser import parse_repo
from graph_builder import build_graph
from summarizer import summarize_function, answer_question, find_relevant_functions
import database
import auth

app = FastAPI()
database.init_db()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# per-user "currently open repo" cache, keyed by user_id, so /summarize and /ask
# know which repo's functions to search without re-fetching from DB every call
CURRENT = {}


class SignupRequest(BaseModel):
    email: EmailStr
    password: str


class RepoRequest(BaseModel):
    github_url: str


class QuestionRequest(BaseModel):
    question: str


# ---------- auth ----------

@app.post("/signup")
def signup(req: SignupRequest):
    if database.get_user_by_email(req.email):
        raise HTTPException(status_code=400, detail="Email already registered")
    if len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    password_hash = auth.hash_password(req.password)
    user_id = database.create_user(req.email, password_hash)
    token = auth.create_access_token(user_id, req.email)
    return {"access_token": token, "token_type": "bearer"}


@app.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends()):
    # form_data.username holds the email (OAuth2 spec calls it "username")
    user = database.get_user_by_email(form_data.username)
    if not user or not auth.verify_password(form_data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    token = auth.create_access_token(user["id"], user["email"])
    return {"access_token": token, "token_type": "bearer"}


@app.get("/me")
def get_me(user_id: int = Depends(auth.get_current_user_id)):
    user = database.get_user_by_id(user_id)
    return {"id": user["id"], "email": user["email"]}


# ---------- repo analysis (all protected: require login) ----------

@app.post("/analyze")
def analyze_repo(req: RepoRequest, user_id: int = Depends(auth.get_current_user_id)):
    tmp_dir = tempfile.mkdtemp()
    try:
        subprocess.run(
            ["git", "clone", "--depth", "1", req.github_url, tmp_dir],
            check=True, capture_output=True, timeout=120,
        )
        functions = parse_repo(tmp_dir)
        graph = build_graph(functions)

        repo_id = database.save_repo_analysis(user_id, req.github_url, graph, functions)
        CURRENT[user_id] = {"repo_id": repo_id, "functions": functions}

        return {"repo_id": repo_id, "graph": graph, "function_count": len(functions)}
    except subprocess.CalledProcessError as e:
        return {"error": f"Failed to clone repo: {e.stderr.decode() if e.stderr else str(e)}"}
    except subprocess.TimeoutExpired:
        return {"error": "Repo too large or clone timed out. Try a smaller repo."}
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


@app.get("/history")
def get_history(user_id: int = Depends(auth.get_current_user_id)):
    return {"repos": database.list_repos(user_id)}


@app.get("/history/{repo_id}")
def open_repo(repo_id: int, user_id: int = Depends(auth.get_current_user_id)):
    data = database.get_repo(repo_id, user_id)
    if not data:
        return {"error": "Repo not found."}

    CURRENT[user_id] = {"repo_id": repo_id, "functions": data["functions"]}

    return {
        "repo_id": repo_id,
        "github_url": data["github_url"],
        "repo_name": data["repo_name"],
        "graph": data["graph"],
        "function_count": data["function_count"],
    }


@app.delete("/history/{repo_id}")
def remove_repo(repo_id: int, user_id: int = Depends(auth.get_current_user_id)):
    database.delete_repo(repo_id, user_id)
    if CURRENT.get(user_id, {}).get("repo_id") == repo_id:
        CURRENT.pop(user_id, None)
    return {"deleted": repo_id}


@app.get("/summarize/{function_id:path}")
def summarize(function_id: str, user_id: int = Depends(auth.get_current_user_id)):
    functions = CURRENT.get(user_id, {}).get("functions", [])
    fn = next((f for f in functions if f["id"] == function_id), None)
    if not fn:
        return {"error": "Function not found. Analyze or open a repo first."}
    summary = summarize_function(fn["name"], fn["code"])
    return {"name": fn["name"], "summary": summary}


@app.post("/ask")
def ask(req: QuestionRequest, user_id: int = Depends(auth.get_current_user_id)):
    functions = CURRENT.get(user_id, {}).get("functions", [])
    if not functions:
        return {"error": "Analyze or open a repo first."}
    relevant = find_relevant_functions(req.question, functions)
    answer = answer_question(req.question, relevant)
    return {"answer": answer, "sources": [f["name"] for f in relevant]}


@app.get("/")
def root():
    return {"status": "running"}