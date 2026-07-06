import React from "react";

export const SkeletonCard = () => (
  <div className="card" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
    <div className="skeleton" style={{ height: "24px", width: "70%", borderRadius: "var(--radius-sm)" }}></div>
    <div style={{ display: "flex", gap: "1rem" }}>
      <div className="skeleton" style={{ height: "16px", width: "40%", borderRadius: "var(--radius-sm)" }}></div>
      <div className="skeleton" style={{ height: "16px", width: "30%", borderRadius: "var(--radius-sm)" }}></div>
    </div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.5rem" }}>
      <div className="skeleton" style={{ height: "24px", width: "80px", borderRadius: "12px" }}></div>
      <div className="skeleton" style={{ height: "32px", width: "32px", borderRadius: "var(--radius-sm)" }}></div>
    </div>
  </div>
);

export const SkeletonHistoryList = () => (
  <div style={{
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
    gap: "1.5rem"
  }}>
    <SkeletonCard />
    <SkeletonCard />
    <SkeletonCard />
  </div>
);

export const SkeletonGraph = () => (
  <div style={{
    width: "100%",
    height: "100%",
    minHeight: "500px",
    display: "flex",
    position: "relative",
    overflow: "hidden",
    borderRadius: "var(--radius-lg)",
    backgroundColor: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    alignItems: "center",
    justifyContent: "center"
  }}>
    {/* Visual representations of nodes */}
    <div className="skeleton" style={{ position: "absolute", top: "10%", left: "45%", width: "120px", height: "40px", borderRadius: "var(--radius-sm)" }}></div>
    <div className="skeleton" style={{ position: "absolute", top: "35%", left: "20%", width: "120px", height: "40px", borderRadius: "var(--radius-sm)" }}></div>
    <div className="skeleton" style={{ position: "absolute", top: "35%", left: "70%", width: "120px", height: "40px", borderRadius: "var(--radius-sm)" }}></div>
    <div className="skeleton" style={{ position: "absolute", top: "60%", left: "15%", width: "120px", height: "40px", borderRadius: "var(--radius-sm)" }}></div>
    <div className="skeleton" style={{ position: "absolute", top: "60%", left: "45%", width: "120px", height: "40px", borderRadius: "var(--radius-sm)" }}></div>
    <div className="skeleton" style={{ position: "absolute", top: "60%", left: "75%", width: "120px", height: "40px", borderRadius: "var(--radius-sm)" }}></div>
    
    {/* Subtly moving background elements to look like a graph is rendering */}
    <div style={{ textAlign: "center", zIndex: 10 }}>
      <div className="skeleton" style={{ height: "24px", width: "200px", margin: "0 auto 10px auto", borderRadius: "var(--radius-sm)" }}></div>
      <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>Synthesizing dependencies and cycles...</p>
    </div>
  </div>
);

export const SkeletonSidebar = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: "1rem", padding: "1rem" }}>
    <div className="skeleton" style={{ height: "30px", width: "40%", borderRadius: "var(--radius-sm)" }}></div>
    <div className="skeleton" style={{ height: "15px", width: "100%", borderRadius: "var(--radius-sm)" }}></div>
    <div className="skeleton" style={{ height: "15px", width: "95%", borderRadius: "var(--radius-sm)" }}></div>
    <div className="skeleton" style={{ height: "15px", width: "90%", borderRadius: "var(--radius-sm)" }}></div>
    <div className="skeleton" style={{ height: "15px", width: "60%", borderRadius: "var(--radius-sm)" }}></div>
    
    <div style={{ height: "1px", backgroundColor: "var(--border-color)", margin: "0.5rem 0" }}></div>
    
    <div className="skeleton" style={{ height: "25px", width: "30%", borderRadius: "var(--radius-sm)" }}></div>
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      <div className="skeleton" style={{ height: "12px", width: "100%", borderRadius: "var(--radius-sm)" }}></div>
      <div className="skeleton" style={{ height: "12px", width: "85%", borderRadius: "var(--radius-sm)" }}></div>
      <div className="skeleton" style={{ height: "12px", width: "90%", borderRadius: "var(--radius-sm)" }}></div>
    </div>
  </div>
);
