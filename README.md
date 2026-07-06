# Codebase Explainer

An AI-powered tool that takes any public GitHub repository and gives you an instant onboarding experience: a visual dependency graph, plain-English function summaries, a chat assistant to ask questions about the code, and automated code-health analytics.

Built to solve a real problem — jumping into an unfamiliar codebase is slow. This tool parses the repo's actual structure (not just text) and uses that structure to ground both a visual map and an LLM's answers, instead of relying on the LLM to guess at code it hasn't actually analyzed.

---

## Architecture

```
┌─────────────┐      ┌──────────────┐      ┌─────────────────┐
│   React     │──────▶   FastAPI    │──────▶  tree-sitter     │
│  Frontend   │◀──────│   Backend    │◀──────│  (AST parsing)  │
└─────────────┘      └──────┬───────┘      └─────────────────┘
                             │
                     ┌───────┴────────┐
                     │                │
              ┌──────▼─────┐   ┌──────▼──────┐
              │   SQLite    │   │  Gemini API  │
              │ (users,     │   │  (summaries, │
              │  repos,     │   │   Q&A, tours,│
              │  bookmarks) │   │   READMEs)   │
              └─────────────┘   └──────────────┘
```

**How it works, end to end:**
1. `parser.py` uses [tree-sitter](https://tree-sitter.github.io/) to parse every `.py` file in a cloned repo into an AST, extracting function/class definitions and the calls made inside each one.
2. A second pass resolves call names to actual function IDs across files, producing a call graph.
3. `graph_builder.py` converts this into `{nodes, edges}` for visualization.
4. `analytics.py` runs graph algorithms over this structure — reverse-edge lookups for dead code/most-called rankings, and DFS-based cycle detection for circular dependencies.
5. `summarizer.py` sends specific functions (not the whole repo) to Gemini as grounded context, so summaries and chat answers are based on real, retrieved code rather than the model's general knowledge.
6. Everything is persisted per-user in SQLite, gated behind JWT authentication.

---

## Features

**Core**
- **JWT-Based Authentication:** Sign up and log in securely. Passwords are encrypted using bcrypt hashing in the database, and JWT tokens are stored in React context and `localStorage` to persist user sessions.
- **Clone & Parse:** Clones public GitHub Python repositories dynamically in a sandbox.
- **Interactive Dependency Graph:** Visualizes your codebase call graph using React Flow.
- **Function Summary:** Click any node to fetch a concise, grounded description from Gemini.
- **AI Chat Assistant:** Ask questions about codebases and receive answers grounded directly in matching function context, with inline tags linking back to node definitions.
- **Bookmarks & Notes:** Pin reference notes to specific functions.
- **Persistent Repo History:** Grid layout of past indexed repos per user, enabling quick opening or deletion of graph caches.

**Code Intelligence**
- **Complexity Heatmap:** Graph nodes are colored along an HSL scale (Green = simple, Red = highly complex) based on size/call-count heuristics.
- **Dead Code Detection:** Visualizes unreferenced functions (zero incoming calls) with distinct dashed gray styles.
- **Entry Point Detection:** Locates starting paths (e.g. main/route handlers) to structure call graphs.
- **Circular Dependency Detection:** Highlights mutual dependencies (loops) in warnings using DFS cycle traversals.
- **Rankings:** Lists couplings (most-called functions) and line sizes (largest functions).
- **Repository Health Score:** Aggregates complexity, cycles, and dead-code count into a single color-coded badge.

**AI Features**
- **Guided Code Tours:** Generates a walkthrough following call graphs from entry points, letting you step through and auto-center the graph viewport on each function.
- **Automated READMEs:** Compiles markdown documentation drafts detailing repo features, architectures, and quality metrics.
- **Debounced Function Search:** Instantly pans and highlights node shapes in the graph as you type.

---

## Tech Stack

- **Backend:** Python, FastAPI, tree-sitter, SQLite
- **Auth:** JWT (python-jose), bcrypt password hashing (passlib)
- **AI:** Google Gemini API (`gemini-2.5-flash`)
- **Frontend:** React 18 (Vite), React Router 6, React Flow, Lucide Icons

---

## Running Locally

### Backend Setup:
1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Activate your virtual environment:
   ```bash
   # Windows (PowerShell)
   ..\venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure environment keys. Create a `.env` file in the **root** project directory (`codebase-explainer/`):
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   JWT_SECRET_KEY=secure_random_key_string
   ```
5. Start the server using uvicorn:
   ```bash
   python -m uvicorn main:app --reload --port 8000
   ```
   *The backend will boot up at `http://127.0.0.1:8000`.*

### Frontend Setup:
1. Navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install Node packages:
   ```bash
   npm install
   ```
3. Boot the development web server:
   ```bash
   npm run dev
   ```
   *The client interface will run at `http://localhost:5173`.*

> [!TIP]
> **Windows localhost Mismatch:** Modern browsers on Windows resolve `localhost` to the IPv6 loopback (`[::1]`), while `uvicorn` listens on IPv4 (`127.0.0.1`). The frontend has been configured to call `http://127.0.0.1:8000` directly to prevent any fetch network errors.

---

## Known Limitations

- Parsing currently supports Python only (JS/TS support would follow the same tree-sitter pattern)
- Call resolution is name-based, so it can't distinguish two different functions that share a name across unrelated files
- The health score and complexity heatmap are intentionally simple heuristics, not formally validated software metrics
- SQLite is used for simplicity; a hosted Postgres instance would be the next step for production use

---

## Roadmap

Scoped out for now, but designed for:
- GitHub OAuth + private repo support
- Multi-language parsing (JavaScript, Java, Go)
- Security scanning (hardcoded secrets, SQL injection patterns, dependency vulnerabilities)
- Semantic/embedding-based code search
- Pull request and commit-level analysis
- Repository version comparison and diffing

---

## Why This Project

Most "AI wrapper" projects just pipe an entire file into an LLM and hope for the best. This one is built around the idea that grounding matters: the graph, the health metrics, and the guided tour all come from deterministic parsing and graph algorithms, and the LLM is only used where it adds real value — natural-language explanation, not code understanding it doesn't actually have.
