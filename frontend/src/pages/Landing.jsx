import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Terminal, GitBranch, Cpu, MessageSquareCode, Activity, ChevronRight, CheckCircle } from "lucide-react";

export const Landing = () => {
  const { user } = useAuth();

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      {/* Hero Section */}
      <section style={{
        padding: "5rem 2rem 4rem 2rem",
        textAlign: "center",
        maxWidth: "900px",
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "1.5rem"
      }}>
        <div style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.5rem",
          backgroundColor: "var(--primary-light)",
          color: "var(--primary)",
          padding: "0.5rem 1rem",
          borderRadius: "9999px",
          fontSize: "0.85rem",
          fontWeight: 600
        }}>
          <Activity size={14} />
          <span>Code Intelligence Platform</span>
        </div>

        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: "3.5rem",
          fontWeight: 800,
          lineHeight: "1.15",
          letterSpacing: "-0.025em",
          color: "var(--text-primary)"
        }}>
          Visualize & Understand Your <br />
          <span style={{
            backgroundImage: "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent"
          }}>Entire Codebase</span> Instantly
        </h1>

        <p style={{
          fontSize: "1.15rem",
          color: "var(--text-secondary)",
          lineHeight: "1.6",
          maxWidth: "640px",
          margin: "0.5rem auto 1.5rem auto"
        }}>
          Paste any public GitHub repository URL. We generate a full interactive call graph of your functions, measure code complexity, trace dead code, and let you ask AI questions.
        </p>

        <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
          {user ? (
            <Link to="/analyze" className="btn btn-primary" style={{ padding: "0.8rem 1.8rem", fontSize: "0.95rem" }}>
              Go to Dashboard
              <ChevronRight size={18} />
            </Link>
          ) : (
            <>
              <Link to="/signup" className="btn btn-primary" style={{ padding: "0.8rem 1.8rem", fontSize: "0.95rem" }}>
                Get Started Free
                <ChevronRight size={18} />
              </Link>
              <Link to="/about" className="btn btn-secondary" style={{ padding: "0.8rem 1.8rem", fontSize: "0.95rem" }}>
                How It Works
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Feature Section Grid */}
      <section style={{
        backgroundColor: "var(--bg-secondary)",
        borderTop: "1px solid var(--border-color)",
        borderBottom: "1px solid var(--border-color)",
        padding: "5rem 2rem",
        transition: "var(--transition)"
      }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "3.5rem" }}>
            <h2 style={{ fontSize: "2rem", marginBottom: "1rem" }}>Engineered for Deep Code Discovery</h2>
            <p style={{ color: "var(--text-secondary)", maxWidth: "580px", margin: "0 auto" }}>
              Explore call hierarchies, code hot-spots, and structural analysis powered by AST indexers and LLM explanations.
            </p>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "2rem"
          }}>
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{
                backgroundColor: "var(--primary-light)",
                color: "var(--primary)",
                width: "48px",
                height: "48px",
                borderRadius: "var(--radius-md)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}>
                <GitBranch size={24} />
              </div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 600 }}>Interactive Dependency Graphs</h3>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: "1.5" }}>
                Visualize your modules and functions as an interactive React Flow network. Pan, zoom, and highlight paths dynamically.
              </p>
            </div>

            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{
                backgroundColor: "rgba(99, 102, 241, 0.1)",
                color: "var(--secondary)",
                width: "48px",
                height: "48px",
                borderRadius: "var(--radius-md)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}>
                <Cpu size={24} />
              </div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 600 }}>Complexity Heatmaps</h3>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: "1.5" }}>
                Identify code risks instantly. Nodes are color-coded based on Cyclomatic Complexity (green is clean, red is highly nested).
              </p>
            </div>

            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{
                backgroundColor: "rgba(245, 158, 11, 0.1)",
                color: "var(--warning)",
                width: "48px",
                height: "48px",
                borderRadius: "var(--radius-md)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}>
                <MessageSquareCode size={24} />
              </div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 600 }}>AI Summaries & Chat</h3>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: "1.5" }}>
                Click any function node to get instant high-fidelity summaries. Talk to our AI companion to answer queries across files.
              </p>
            </div>

            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{
                backgroundColor: "rgba(6, 182, 212, 0.1)",
                color: "var(--info)",
                width: "48px",
                height: "48px",
                borderRadius: "var(--radius-md)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}>
                <Activity size={24} />
              </div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 600 }}>Code Health Analysis</h3>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: "1.5" }}>
                Get an aggregated Health Score card highlighting circular dependencies, unreferenced dead code, and largest functions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Steps Section */}
      <section style={{ padding: "5rem 2rem", maxWidth: "1000px", margin: "0 auto", width: "100%" }}>
        <h2 style={{ fontSize: "2rem", textAlign: "center", marginBottom: "3rem" }}>Get Started in Three Steps</h2>
        
        <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
          <div style={{ display: "flex", gap: "1.5rem", alignItems: "flex-start" }}>
            <div style={{
              backgroundColor: "var(--primary)",
              color: "white",
              fontSize: "1.15rem",
              fontWeight: 700,
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}>1</div>
            <div>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 600, marginBottom: "0.25rem" }}>Create your account</h3>
              <p style={{ color: "var(--text-secondary)" }}>Sign up quickly with your email and set up a secure profile.</p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "1.5rem", alignItems: "flex-start" }}>
            <div style={{
              backgroundColor: "var(--primary)",
              color: "white",
              fontSize: "1.15rem",
              fontWeight: 700,
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}>2</div>
            <div>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 600, marginBottom: "0.25rem" }}>Analyze a codebase</h3>
              <p style={{ color: "var(--text-secondary)" }}>Paste any public repository URL. Our backend parses it, builds an AST, and compiles dependencies.</p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "1.5rem", alignItems: "flex-start" }}>
            <div style={{
              backgroundColor: "var(--primary)",
              color: "white",
              fontSize: "1.15rem",
              fontWeight: 700,
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }}>3</div>
            <div>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 600, marginBottom: "0.25rem" }}>Inspect with AI</h3>
              <p style={{ color: "var(--text-secondary)" }}>Interact with the visual nodes, bookmark critical logic, generate readmes, and run guided tours.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        marginTop: "auto",
        backgroundColor: "var(--bg-secondary)",
        borderTop: "1px solid var(--border-color)",
        padding: "2rem",
        textAlign: "center",
        fontSize: "0.85rem",
        color: "var(--text-muted)",
        transition: "var(--transition)"
      }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
          <div>&copy; 2026 CodeBase Explainer. Built with Gemini 3.5 & React.</div>
          <div style={{ display: "flex", gap: "1.5rem" }}>
            <Link to="/about" style={{ color: "var(--text-muted)", textDecoration: "none" }}>About</Link>
            <a href="https://github.com" target="_blank" rel="noreferrer" style={{ color: "var(--text-muted)", textDecoration: "none" }}>GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
