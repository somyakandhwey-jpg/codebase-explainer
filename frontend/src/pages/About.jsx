import React from "react";
import { Terminal, GitBranch, Cpu, MessageSquareCode, Layers, Server } from "lucide-react";

export const About = () => {
  return (
    <div style={{
      maxWidth: "1000px",
      margin: "0 auto",
      padding: "3rem 2rem",
      display: "flex",
      flexDirection: "column",
      gap: "2.5rem"
    }}>
      <div style={{ borderBottom: "1px solid var(--border-color)", paddingBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "2.5rem", fontFamily: "var(--font-display)", fontWeight: 800, marginBottom: "0.5rem" }}>
          Architecture & System Internals
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "1.1rem" }}>
          How CodeBase Explainer extracts metadata, constructs graphs, and explains functionality.
        </p>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
        gap: "2rem"
      }}>
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "var(--primary)" }}>
            <Cpu size={24} />
            <h3 style={{ fontSize: "1.25rem", fontWeight: 600 }}>1. AST Parsing & Tree-Sitter</h3>
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", lineHeight: "1.6" }}>
            When you enter a GitHub repository, the backend clones it into a sandbox and runs parsing algorithms. Using <strong>Tree-sitter</strong>, it reads python/JS/TS source code to construct concrete <strong>Abstract Syntax Trees (ASTs)</strong>.
          </p>
          <ul style={{ paddingLeft: "1.25rem", color: "var(--text-secondary)", fontSize: "0.9rem", display: "flex", flexDirection: "column", gap: "0.375rem" }}>
            <li>Locates all functions and methods.</li>
            <li>Captures exact code boundaries (start/end lines).</li>
            <li>Tracks local variables and function call references.</li>
          </ul>
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "var(--secondary)" }}>
            <GitBranch size={24} />
            <h3 style={{ fontSize: "1.25rem", fontWeight: 600 }}>2. Dependency Graph Construction</h3>
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", lineHeight: "1.6" }}>
            After extraction, the compiler maps the relationship between functions. If function A calls function B, a directed edge is built. This builds a network of files and modules.
          </p>
          <ul style={{ paddingLeft: "1.25rem", color: "var(--text-secondary)", fontSize: "0.9rem", display: "flex", flexDirection: "column", gap: "0.375rem" }}>
            <li>Identifies code coupling (entry points vs leaf nodes).</li>
            <li>Measures node complexity mapping.</li>
            <li>Exports JSON node and edge files dynamically.</li>
          </ul>
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "var(--danger)" }}>
            <Layers size={24} />
            <h3 style={{ fontSize: "1.25rem", fontWeight: 600 }}>3. Cycle & Dead-Code Discovery</h3>
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", lineHeight: "1.6" }}>
            The graph analyzer runs graph traversal algorithms (Depth-First Search - DFS) to locate critical anti-patterns and code quality problems.
          </p>
          <ul style={{ paddingLeft: "1.25rem", color: "var(--text-secondary)", fontSize: "0.9rem", display: "flex", flexDirection: "column", gap: "0.375rem" }}>
            <li><strong>Circular Dependencies:</strong> Identifies feedback loops where functions mutually call one another recursively.</li>
            <li><strong>Dead Code:</strong> Discovers isolated islands with zero incoming edges, meaning they are unreferenced.</li>
          </ul>
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "var(--info)" }}>
            <MessageSquareCode size={24} />
            <h3 style={{ fontSize: "1.25rem", fontWeight: 600 }}>4. AI Engine powered by Gemini</h3>
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", lineHeight: "1.6" }}>
            Once the code context and analytics are built, <strong>Google's Gemini Model</strong> is invoked to provide human-readable guidance.
          </p>
          <ul style={{ paddingLeft: "1.25rem", color: "var(--text-secondary)", fontSize: "0.9rem", display: "flex", flexDirection: "column", gap: "0.375rem" }}>
            <li><strong>Summarizer:</strong> Explains functions concisely on click.</li>
            <li><strong>Q&A Assistant:</strong> Performs semantic lookup of relevant files to answer general natural language questions.</li>
            <li><strong>Tours:</strong> Generates walk-throughs from entry points.</li>
          </ul>
        </div>
      </div>

      <div className="card" style={{
        marginTop: "1rem",
        backgroundColor: "var(--bg-tertiary)",
        display: "flex",
        alignItems: "center",
        gap: "1.5rem",
        padding: "2rem"
      }}>
        <Server size={48} style={{ color: "var(--primary)", flexShrink: 0 }} />
        <div>
          <h3 style={{ fontSize: "1.2rem", fontWeight: 600, marginBottom: "0.25rem" }}>Technology Stack Stack</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: "1.5" }}>
            The backend is built using <strong>FastAPI (Python)</strong>, using sqlite3 for saving parsed user data, subprocesses for secure cloning, and standard AST tools. The frontend is built on <strong>React 18</strong> with <strong>Vite</strong> and <strong>React Flow</strong>.
          </p>
        </div>
      </div>
    </div>
  );
};
