import React, { useState, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Sun, Moon, GitBranch, History, Info, LogOut, Terminal } from "lucide-react";

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(
    localStorage.getItem("theme") === "dark" || 
    (!localStorage.getItem("theme") && window.matchMedia("(prefers-color-scheme: dark)").matches)
  );

  useEffect(() => {
    if (isDark) {
      document.body.classList.add("dark-mode");
      localStorage.setItem("theme", "dark");
    } else {
      document.body.classList.remove("dark-mode");
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark(!isDark);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "1rem 2rem",
      backgroundColor: "var(--bg-secondary)",
      borderBottom: "1px solid var(--border-color)",
      position: "sticky",
      top: 0,
      zIndex: 1000,
      backdropFilter: "blur(8px)",
      WebkitBackdropFilter: "blur(8px)"
    }}>
      <Link to="/" style={{
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        textDecoration: "none",
        color: "var(--text-primary)",
        fontFamily: "var(--font-display)",
        fontWeight: 700,
        fontSize: "1.25rem"
      }}>
        <Terminal size={24} style={{ color: "var(--primary)" }} />
        <span>CodeBase <span style={{ color: "var(--primary)" }}>Explainer</span></span>
      </Link>

      <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          {user ? (
            <>
              <NavLink 
                to="/analyze" 
                style={({ isActive }) => ({
                  display: "flex",
                  alignItems: "center",
                  gap: "0.25rem",
                  textDecoration: "none",
                  fontSize: "0.9rem",
                  fontWeight: 500,
                  color: isActive ? "var(--primary)" : "var(--text-secondary)",
                  transition: "var(--transition)"
                })}
              >
                <GitBranch size={16} />
                <span>Analyze</span>
              </NavLink>
              
              <NavLink 
                to="/history" 
                style={({ isActive }) => ({
                  display: "flex",
                  alignItems: "center",
                  gap: "0.25rem",
                  textDecoration: "none",
                  fontSize: "0.9rem",
                  fontWeight: 500,
                  color: isActive ? "var(--primary)" : "var(--text-secondary)",
                  transition: "var(--transition)"
                })}
              >
                <History size={16} />
                <span>History</span>
              </NavLink>
            </>
          ) : null}

          <NavLink 
            to="/about" 
            style={({ isActive }) => ({
              display: "flex",
              alignItems: "center",
              gap: "0.25rem",
              textDecoration: "none",
              fontSize: "0.9rem",
              fontWeight: 500,
              color: isActive ? "var(--primary)" : "var(--text-secondary)",
              transition: "var(--transition)"
            })}
          >
            <Info size={16} />
            <span>About</span>
          </NavLink>
        </div>

        <div style={{
          height: "20px",
          width: "1px",
          backgroundColor: "var(--border-color)"
        }} />

        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <button 
            onClick={toggleTheme} 
            title="Toggle theme"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-secondary)",
              padding: "0.5rem",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "var(--transition)"
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = "var(--bg-tertiary)"}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = "transparent"}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <span style={{
                fontSize: "0.85rem",
                color: "var(--text-muted)",
                backgroundColor: "var(--bg-tertiary)",
                padding: "0.25rem 0.75rem",
                borderRadius: "var(--radius-sm)"
              }}>{user.email}</span>
              <button 
                onClick={handleLogout}
                className="btn btn-secondary"
                style={{ padding: "0.5rem 1rem", display: "flex", alignItems: "center", gap: "0.25rem" }}
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <Link to="/login" className="btn btn-secondary" style={{ padding: "0.5rem 1rem" }}>Log In</Link>
              <Link to="/signup" className="btn btn-primary" style={{ padding: "0.5rem 1rem" }}>Sign Up</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};
