import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-secondary)"
      }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", width: "250px" }}>
          <div className="skeleton" style={{ height: "20px", borderRadius: "var(--radius-sm)" }}></div>
          <div className="skeleton" style={{ height: "12px", width: "80%", borderRadius: "var(--radius-sm)" }}></div>
          <div className="skeleton" style={{ height: "12px", width: "60%", borderRadius: "var(--radius-sm)" }}></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};
