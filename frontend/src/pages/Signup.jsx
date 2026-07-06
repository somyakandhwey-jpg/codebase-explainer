import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Terminal, Key, Mail, ArrowRight } from "lucide-react";

export const Signup = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { signup } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      addToast("Please fill in all fields", "warning");
      return;
    }
    if (password.length < 6) {
      addToast("Password must be at least 6 characters long", "warning");
      return;
    }

    setLoading(true);
    try {
      await signup(email, password);
      addToast("Registration successful! Welcome to CodeBase Explainer.", "success");
      navigate("/analyze");
    } catch (err) {
      addToast(err.message || "Failed to sign up", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      minHeight: "calc(100vh - 70px)",
      padding: "2rem",
      backgroundColor: "var(--bg-primary)",
      transition: "var(--transition)"
    }}>
      <div className="card" style={{
        width: "100%",
        maxWidth: "420px",
        padding: "2.5rem 2rem",
        display: "flex",
        flexDirection: "column",
        gap: "1.5rem"
      }}>
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem" }}>
          <div style={{
            backgroundColor: "var(--primary-light)",
            color: "var(--primary)",
            width: "42px",
            height: "42px",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}>
            <Terminal size={20} />
          </div>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700 }}>Create Your Account</h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Start exploring code dependencies with AI</p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <div className="form-group">
            <label className="form-label" htmlFor="signup-email">Email Address</label>
            <div style={{ position: "relative" }}>
              <Mail size={16} style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-muted)"
              }} />
              <input
                id="signup-email"
                type="email"
                className="form-input"
                placeholder="developer@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: "2.5rem" }}
                disabled={loading}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="signup-password">Password</label>
            <div style={{ position: "relative" }}>
              <Key size={16} style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-muted)"
              }} />
              <input
                id="signup-password"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: "2.5rem" }}
                disabled={loading}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", padding: "0.75rem", gap: "0.5rem" }}
            disabled={loading}
          >
            {loading ? "Registering..." : "Create Account"}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <div style={{
          textAlign: "center",
          fontSize: "0.875rem",
          color: "var(--text-secondary)",
          borderTop: "1px solid var(--border-color)",
          paddingTop: "1.25rem",
          marginTop: "0.5rem"
        }}>
          Already have an account?{" "}
          <Link to="/login" style={{
            color: "var(--primary)",
            textDecoration: "none",
            fontWeight: 600
          }}>Log In</Link>
        </div>
      </div>
    </div>
  );
};
