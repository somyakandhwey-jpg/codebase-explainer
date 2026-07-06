import sqlite3
import json
from datetime import datetime
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "data.db"


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_connection()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS repos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            github_url TEXT NOT NULL,
            repo_name TEXT NOT NULL,
            function_count INTEGER NOT NULL,
            graph_json TEXT NOT NULL,
            functions_json TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS bookmarks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            repo_id INTEGER NOT NULL,
            function_id TEXT NOT NULL,
            function_name TEXT NOT NULL,
            note TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users (id),
            FOREIGN KEY (repo_id) REFERENCES repos (id)
        )
    """)
    conn.commit()
    conn.close()


def create_user(email, password_hash):
    conn = get_connection()
    cursor = conn.execute(
        "INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)",
        (email, password_hash, datetime.utcnow().isoformat()),
    )
    conn.commit()
    user_id = cursor.lastrowid
    conn.close()
    return user_id


def get_user_by_email(email):
    conn = get_connection()
    row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    conn.close()
    return dict(row) if row else None


def get_user_by_id(user_id):
    conn = get_connection()
    row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    conn.close()
    return dict(row) if row else None


def save_repo_analysis(user_id, github_url, graph, functions):
    repo_name = github_url.rstrip("/").split("/")[-1].replace(".git", "")
    conn = get_connection()
    cursor = conn.execute(
        """INSERT INTO repos (user_id, github_url, repo_name, function_count, graph_json, functions_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (
            user_id,
            github_url,
            repo_name,
            len(functions),
            json.dumps(graph),
            json.dumps(functions),
            datetime.utcnow().isoformat(),
        ),
    )
    conn.commit()
    repo_id = cursor.lastrowid
    conn.close()
    return repo_id


def list_repos(user_id):
    conn = get_connection()
    rows = conn.execute(
        "SELECT id, github_url, repo_name, function_count, created_at FROM repos WHERE user_id = ? ORDER BY created_at DESC",
        (user_id,),
    ).fetchall()
    conn.close()
    return [dict(row) for row in rows]


def get_repo(repo_id, user_id):
    conn = get_connection()
    row = conn.execute(
        "SELECT * FROM repos WHERE id = ? AND user_id = ?", (repo_id, user_id)
    ).fetchone()
    conn.close()
    if not row:
        return None
    data = dict(row)
    data["graph"] = json.loads(data.pop("graph_json"))
    data["functions"] = json.loads(data.pop("functions_json"))
    return data


def delete_repo(repo_id, user_id):
    conn = get_connection()
    conn.execute("DELETE FROM repos WHERE id = ? AND user_id = ?", (repo_id, user_id))
    conn.commit()
    conn.close()


def add_bookmark(user_id, repo_id, function_id, function_name, note=""):
    conn = get_connection()
    cursor = conn.execute(
        """INSERT INTO bookmarks (user_id, repo_id, function_id, function_name, note, created_at)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (user_id, repo_id, function_id, function_name, note, datetime.utcnow().isoformat()),
    )
    conn.commit()
    bookmark_id = cursor.lastrowid
    conn.close()
    return bookmark_id


def list_bookmarks(user_id, repo_id):
    conn = get_connection()
    rows = conn.execute(
        "SELECT * FROM bookmarks WHERE user_id = ? AND repo_id = ? ORDER BY created_at DESC",
        (user_id, repo_id),
    ).fetchall()
    conn.close()
    return [dict(row) for row in rows]


def delete_bookmark(bookmark_id, user_id):
    conn = get_connection()
    conn.execute("DELETE FROM bookmarks WHERE id = ? AND user_id = ?", (bookmark_id, user_id))
    conn.commit()
    conn.close()