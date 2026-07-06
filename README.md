# CodeBase Explainer 🌐🔍

CodeBase Explainer is a professional SaaS-style companion tool designed to index, visualize, and understand codebases. By utilizing Abstract Syntax Trees (AST) and directed graphs, it models calls between functions, flags anti-patterns (circular dependencies, dead code), and leverages **Google Gemini** for interactive chat queries, code tours, and documentation drafts.

---

## 🏛️ System Architecture

The application is structured into a fast Python service layer and a responsive visual workspace:

```mermaid
graph TD
    A[React Flow UI] -->|Fetch API| B[FastAPI Backend]
    B -->|Clone & Parse| C[Git Sandbox]
    C -->|Tree-Sitter AST| D[Python Functions Extractions]
    D -->|DFS Algorithms| E[Complexity & Cycle Analytics]
    E -->|JSON Schema| B
    B -->|Semantic Context| F[Google Gemini AI Engine]
    F -->|markdown / summaries / tours| A
```

### Tech Stack
* **Frontend:** React 18 (Vite), React Router 6, React Flow (interactive graphs), Lucide Icons, Custom Toast & Theme Management.
* **Backend:** FastAPI (Python), SQLite3 (history database), Uvicorn, `tree-sitter-python` (AST extraction), Google GenAI SDK (Gemini 2.5/3.5 models).

---

## 🚀 Key Features

1. **Interactive Call-Graph View:**
   * Dynamic layouts mapping call hierarchies starting from entry points downwards.
   * **Complexity Heatmaps:** Nodes are colored continuously using HSL ranges (Green = simple, Red = highly nested).
   * **Dead Code Identification:** Muted, dashed gray styles automatically flag functions with zero incoming calls.
2. **AI Code Companion:**
   * **Chat:** Query file structures using AI, complete with source tags linking back into the active graph.
   * **Summaries:** Click any function node to fetch an instant plain-English logic summary.
   * **README Compiler:** Generate fully structured markdown documentation drafts.
   * **Guided Code Tours:** Run step-by-step walkthroughs starting from entry points, centering the graph viewport on each step.
3. **Advanced Code Insights:**
   * Lists coupling metrics (most-called functions) and sizing metrics (largest lines of code).
   * Flags recursive reference loops (circular dependencies) highlighting exactly where code is tightly coupled.
4. **History & Bookmarks:**
   * Card-grid browser to reopen past analyses instantly.
   * Reference notes and bookmark flags saved directly to individual function nodes.

---

## 🛠️ Installation & Setup

Ensure you have **Node.js (v18+)** and **Python (v3.10+)** installed.

### 1. Environment Configuration
Create a `.env` file in the project root directory and add your Google Gemini API key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
JWT_SECRET_KEY=generate_a_secure_random_string
```

### 2. Start Backend (FastAPI)
1. Open a terminal and move to the project root.
2. Activate the local Python virtual environment:
   ```powershell
   # Windows (PowerShell)
   .\venv\Scripts\activate
   ```
3. Navigate to the `backend` folder and start the server:
   ```powershell
   cd backend
   python -m uvicorn main:app --reload --port 8000
   ```
   *The backend will listen on `http://127.0.0.1:8000`.*

### 3. Start Frontend (React + Vite)
1. Open a second terminal.
2. Navigate to the `frontend` folder:
   ```powershell
   cd frontend
   npm run dev
   ```
   *The frontend dev server will launch at `http://localhost:5173`.*

---

## 🧪 Try a Sample Repository
To test the visualizer, create an account, go to `/analyze` and try pasting:
* **Bottle Web Framework:** `https://github.com/bottlepy/bottle` (Excellent for highly connected single-file routing calls).
* **Starlette ASGI Toolkit:** `https://github.com/encode/starlette` (Great for checking async methods and folders).
