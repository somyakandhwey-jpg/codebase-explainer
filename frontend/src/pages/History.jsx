import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { useToast } from "../context/ToastContext";
import { SkeletonHistoryList } from "../components/Skeleton";
import { GitFork, Calendar, Code, Trash2, FolderOpen, ExternalLink } from "lucide-react";

export const History = () => {
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();
  const navigate = useNavigate();

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const data = await api.get("/history");
      setRepos(data.repos || []);
    } catch (err) {
      addToast(err.message || "Failed to fetch repositories history", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDelete = async (e, repoId) => {
    e.stopPropagation(); // Prevent card click trigger
    if (!window.confirm("Are you sure you want to delete this repository analysis?")) {
      return;
    }

    try {
      await api.delete(`/history/${repoId}`);
      setRepos((prev) => prev.filter((r) => r.id !== repoId));
      addToast("Repository analysis deleted successfully", "success");
    } catch (err) {
      addToast(err.message || "Failed to delete repository", "error");
    }
  };

  const handleOpen = (repoId) => {
    navigate(`/analyze?repoId=${repoId}`);
  };

  return (
    <div style={{
      maxWidth: "1100px",
      margin: "0 auto",
      padding: "3rem 2rem",
      width: "100%",
      display: "flex",
      flexDirection: "column",
      gap: "2rem"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-color)", paddingBottom: "1.5rem" }}>
        <div>
          <h1 style={{ fontSize: "2.25rem", fontFamily: "var(--font-display)", fontWeight: 800, marginBottom: "0.25rem" }}>
            Analysis History
          </h1>
          <p style={{ color: "var(--text-secondary)" }}>
            Access and manage previously indexed codebases.
          </p>
        </div>
        {!loading && repos.length > 0 && (
          <button onClick={() => navigate("/analyze")} className="btn btn-primary">
            Analyze New Repo
          </button>
        )}
      </div>

      {loading ? (
        <SkeletonHistoryList />
      ) : repos.length === 0 ? (
        <div style={{
          padding: "4rem 2rem",
          textAlign: "center",
          backgroundColor: "var(--bg-secondary)",
          borderRadius: "var(--radius-lg)",
          border: "1px dashed var(--border-color)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "1rem"
        }}>
          <GitFork size={48} style={{ color: "var(--text-muted)" }} />
          <h3 style={{ fontSize: "1.25rem", fontWeight: 600 }}>No codebases indexed yet</h3>
          <p style={{ color: "var(--text-secondary)", maxWidth: "360px" }}>
            Paste a public GitHub URL on the dashboard to build its dependency graph.
          </p>
          <button onClick={() => navigate("/analyze")} className="btn btn-primary" style={{ marginTop: "0.5rem" }}>
            Start First Analysis
          </button>
        </div>
      ) : (
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
          gap: "1.5rem"
        }}>
          {repos.map((repo) => (
            <div 
              key={repo.id} 
              onClick={() => handleOpen(repo.id)}
              className="card" 
              style={{
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                gap: "1.25rem",
                position: "relative"
              }}
            >
              <div>
                <h3 style={{
                  fontSize: "1.2rem",
                  fontWeight: 700,
                  marginBottom: "0.25rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem"
                }}>
                  <span>{repo.repo_name}</span>
                </h3>
                <a 
                  href={repo.github_url} 
                  target="_blank" 
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--text-muted)",
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    wordBreak: "break-all"
                  }}
                  onMouseOver={(e) => e.currentTarget.style.color = "var(--primary)"}
                  onMouseOut={(e) => e.currentTarget.style.color = "var(--text-muted)"}
                >
                  <span>{repo.github_url}</span>
                  <ExternalLink size={12} />
                </a>
              </div>

              <div style={{
                display: "flex",
                gap: "1rem",
                borderTop: "1px solid var(--border-color)",
                borderBottom: "1px solid var(--border-color)",
                padding: "0.75rem 0",
                fontSize: "0.85rem",
                color: "var(--text-secondary)"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                  <Code size={14} style={{ color: "var(--primary)" }} />
                  <span><strong>{repo.function_count}</strong> functions</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                  <Calendar size={14} style={{ color: "var(--secondary)" }} />
                  <span>{new Date(repo.created_at + "Z").toLocaleDateString()}</span>
                </div>
              </div>

              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <button className="btn btn-secondary" style={{
                  padding: "0.4rem 0.8rem",
                  fontSize: "0.8rem",
                  gap: "0.25rem"
                }}>
                  <FolderOpen size={14} />
                  <span>Open Graph</span>
                </button>
                
                <button 
                  onClick={(e) => handleDelete(e, repo.id)}
                  title="Delete analysis"
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--danger)",
                    padding: "0.5rem",
                    borderRadius: "var(--radius-sm)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "var(--transition)"
                  }}
                  onMouseOver={(e) => e.currentTarget.style.backgroundColor = "rgba(239, 68, 68, 0.1)"}
                  onMouseOut={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
