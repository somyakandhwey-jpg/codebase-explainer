import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../services/api";
import { useToast } from "../context/ToastContext";
import { GraphView } from "../components/GraphView";
import { SkeletonGraph, SkeletonSidebar } from "../components/Skeleton";
import ReactMarkdown from "react-markdown";
import { 
  Search, GitFork, AlertTriangle, MessageSquare, List, Map, 
  BookOpen, Bookmark, Clipboard, Send, Code, Info, ShieldAlert,
  ArrowRight, Sparkles, Star, ChevronLeft, ChevronRight, X, Play
} from "lucide-react";

export const Analyze = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const repoIdParam = searchParams.get("repoId");
  const { addToast } = useToast();

  // URL & Repository state
  const [githubUrl, setGithubUrl] = useState("");
  const [repoData, setRepoData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Graph states
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [selectedNodeDetails, setSelectedNodeDetails] = useState(null);
  const [summary, setSummary] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const searchContainerRef = useRef(null);

  // Bookmark states
  const [bookmarks, setBookmarks] = useState([]);
  const [isBookmarking, setIsBookmarking] = useState(false);
  const [bookmarkNote, setBookmarkNote] = useState("");
  const [bookmarkLoading, setBookmarkLoading] = useState(false);

  // Side Panel Tabs
  const [activeTab, setActiveTab] = useState("insights"); // 'chat' | 'insights' | 'tour' | 'readme'

  // Chat states
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const chatBottomRef = useRef(null);

  // Code Tour states
  const [tourData, setTourData] = useState(null);
  const [tourLoading, setTourLoading] = useState(false);
  const [currentTourStopIndex, setCurrentTourStopIndex] = useState(-1);

  // README states
  const [readmeData, setReadmeData] = useState(null);
  const [readmeLoading, setReadmeLoading] = useState(false);

  // Check for repoId in query params on mount
  useEffect(() => {
    if (repoIdParam) {
      loadRepoFromHistory(repoIdParam);
    }
  }, [repoIdParam]);

  // Click outside search dropdown closer
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setSearchDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setSearchDropdownOpen(false);
      return;
    }

    if (!repoData) return;

    const timer = setTimeout(async () => {
      try {
        const data = await api.get(`/search?q=${encodeURIComponent(searchQuery)}`);
        setSearchResults(data.results || []);
        setSearchDropdownOpen(true);
      } catch (err) {
        console.error("Search failed", err);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, repoData]);

  // Scroll chat window to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, chatLoading]);

  // Load a repository from History
  const loadRepoFromHistory = async (id) => {
    setLoading(true);
    resetWorkspace();
    try {
      const data = await api.get(`/history/${id}`);
      if (data.error) {
        addToast(data.error, "error");
        setSearchParams({});
        return;
      }
      setRepoData(data);
      setGithubUrl(data.github_url || "");
      fetchBookmarks(data.repo_id);
      addToast(`Loaded graph for ${data.repo_name}`, "success");
    } catch (err) {
      addToast(err.message || "Failed to load repository", "error");
      setSearchParams({});
    } finally {
      setLoading(false);
    }
  };

  // Trigger analysis for new URL
  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!githubUrl.trim()) {
      addToast("Please enter a valid GitHub URL", "warning");
      return;
    }

    setLoading(true);
    resetWorkspace();
    try {
      const data = await api.post("/analyze", { github_url: githubUrl.trim() });
      if (data.error) {
        addToast(data.error, "error");
        return;
      }
      setRepoData(data);
      // Synchronize URL query parameter
      setSearchParams({ repoId: data.repo_id });
      fetchBookmarks(data.repo_id);
      addToast("Analysis complete! Rendering call graph.", "success");
    } catch (err) {
      addToast(err.message || "Failed to analyze repository", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchBookmarks = async (repoId) => {
    try {
      const data = await api.get(`/bookmarks/${repoId}`);
      setBookmarks(data.bookmarks || []);
    } catch (err) {
      console.error("Failed to load bookmarks", err);
    }
  };

  const resetWorkspace = () => {
    setRepoData(null);
    setSelectedNodeId(null);
    setSelectedNodeDetails(null);
    setSummary("");
    setBookmarks([]);
    setIsBookmarking(false);
    setBookmarkNote("");
    setChatHistory([]);
    setTourData(null);
    setCurrentTourStopIndex(-1);
    setReadmeData(null);
  };

  // Node selection triggers summarization
  const handleNodeSelect = async (nodeId) => {
    setSelectedNodeId(nodeId);
    
    // Find node details in local state
    const nodeObj = repoData?.graph?.nodes?.find(n => n.id === nodeId);
    if (!nodeObj) return;

    const complexity = repoData?.analytics?.complexity_map?.[nodeId] || 1;
    const isDead = (repoData?.analytics?.dead_code || []).some(item => item.id === nodeId);

    setSelectedNodeDetails({
      id: nodeId,
      name: nodeObj.label,
      file: nodeObj.file,
      line: nodeObj.line,
      complexity,
      isDead
    });

    setSummaryLoading(true);
    setSummary("");
    setIsBookmarking(false);
    setBookmarkNote("");

    try {
      const data = await api.get(`/summarize/${encodeURIComponent(nodeId)}`);
      if (data.error) {
        setSummary(`Error: ${data.error}`);
      } else {
        setSummary(data.summary || "No summary provided.");
      }
    } catch (err) {
      setSummary(`Failed to fetch summary: ${err.message}`);
    } finally {
      setSummaryLoading(false);
    }
  };

  // Save Bookmark
  const handleAddBookmark = async (e) => {
    e.preventDefault();
    if (!repoData || !selectedNodeDetails) return;

    setBookmarkLoading(true);
    try {
      const data = await api.post(`/bookmarks/${repoData.repo_id}`, {
        function_id: selectedNodeDetails.id,
        function_name: selectedNodeDetails.name,
        note: bookmarkNote.trim()
      });
      
      addToast(`Bookmarked ${selectedNodeDetails.name}!`, "success");
      setIsBookmarking(false);
      setBookmarkNote("");
      // Refresh bookmarks list
      fetchBookmarks(repoData.repo_id);
    } catch (err) {
      addToast(err.message || "Failed to add bookmark", "error");
    } finally {
      setBookmarkLoading(false);
    }
  };

  // Remove Bookmark
  const handleDeleteBookmark = async (bookmarkId) => {
    try {
      await api.delete(`/bookmarks/${bookmarkId}`);
      addToast("Bookmark removed", "success");
      if (repoData) fetchBookmarks(repoData.repo_id);
    } catch (err) {
      addToast(err.message || "Failed to delete bookmark", "error");
    }
  };

  // Search list node pick
  const handleSearchPick = (nodeId) => {
    setSearchQuery("");
    setSearchResults([]);
    setSearchDropdownOpen(false);
    handleNodeSelect(nodeId);
  };

  // Submit AI Chat Question
  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMsg = chatInput.trim();
    setChatInput("");
    setChatHistory(prev => [...prev, { role: "user", text: userMsg }]);
    setChatLoading(true);

    try {
      const data = await api.post("/ask", { question: userMsg });
      if (data.error) {
        setChatHistory(prev => [...prev, { role: "ai", text: `Error: ${data.error}` }]);
      } else {
        setChatHistory(prev => [...prev, { 
          role: "ai", 
          text: data.answer, 
          sources: data.sources || [] 
        }]);
      }
    } catch (err) {
      setChatHistory(prev => [...prev, { role: "ai", text: `Error: ${err.message}` }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Load Code Tour
  const generateTour = async () => {
    setTourLoading(true);
    setTourData(null);
    setCurrentTourStopIndex(-1);
    try {
      const data = await api.get("/code-tour");
      if (data.error) {
        addToast(data.error, "error");
      } else {
        setTourData(data);
        if (data.stops?.length > 0) {
          setCurrentTourStopIndex(0);
          // Highlight first stop
          highlightStop(data.stops[0]);
        }
      }
    } catch (err) {
      addToast(err.message || "Failed to fetch code tour", "error");
    } finally {
      setTourLoading(false);
    }
  };

  const highlightStop = (stop) => {
    if (!repoData?.graph?.nodes) return;
    const match = repoData.graph.nodes.find(
      n => n.label === stop.name && n.file === stop.file
    );
    if (match) {
      handleNodeSelect(match.id);
    } else {
      addToast(`Could not find node for stop ${stop.name}`, "info");
    }
  };

  const handleNextStop = () => {
    if (!tourData || currentTourStopIndex >= tourData.stops.length - 1) return;
    const nextIdx = currentTourStopIndex + 1;
    setCurrentTourStopIndex(nextIdx);
    highlightStop(tourData.stops[nextIdx]);
  };

  const handlePrevStop = () => {
    if (!tourData || currentTourStopIndex <= 0) return;
    const prevIdx = currentTourStopIndex - 1;
    setCurrentTourStopIndex(prevIdx);
    highlightStop(tourData.stops[prevIdx]);
  };

  // Load README
  const generateReadme = async () => {
    setReadmeLoading(true);
    setReadmeData(null);
    try {
      const data = await api.get("/readme");
      if (data.error) {
        addToast(data.error, "error");
      } else {
        setReadmeData(data.readme);
      }
    } catch (err) {
      addToast(err.message || "Failed to compile readme documentation", "error");
    } finally {
      setReadmeLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!readmeData) return;
    navigator.clipboard.writeText(readmeData);
    addToast("README.md markdown copied to clipboard!", "success");
  };

  // Health Score Badge styling and rendering helpers
  const getHealthColorClass = (score) => {
    if (score >= 70) return "badge-success";
    if (score >= 40) return "badge-warning";
    return "badge-danger";
  };

  const healthScore = repoData?.analytics?.health_score;

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      height: "calc(100vh - 70px)",
      backgroundColor: "var(--bg-primary)",
      overflow: "hidden",
      transition: "var(--transition)"
    }}>
      
      {/* Top Controls Bar */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0.75rem 1.5rem",
        backgroundColor: "var(--bg-secondary)",
        borderBottom: "1px solid var(--border-color)",
        flexWrap: "wrap",
        gap: "1rem",
        zIndex: 50
      }}>
        
        {/* Repo input */}
        <form onSubmit={handleAnalyze} style={{ display: "flex", gap: "0.5rem", flex: 1, maxWidth: "550px" }}>
          <div style={{ position: "relative", flex: 1 }}>
            <GitFork size={16} style={{
              position: "absolute",
              left: "12px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text-muted)"
            }} />
            <input
              type="text"
              className="form-input"
              placeholder="Paste public GitHub URL (e.g. https://github.com/user/repo)"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              style={{ paddingLeft: "2.5rem", height: "40px" }}
              disabled={loading}
            />
          </div>
          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ height: "40px", flexShrink: 0, fontWeight: 600 }}
            disabled={loading}
          >
            {loading ? "Analyzing..." : "Analyze"}
          </button>
        </form>

        {/* Info header: Repo Name and Health badge */}
        {repoData && !loading && (
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{repoData.repo_name}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{repoData.function_count} Functions parsed</div>
            </div>
            
            {healthScore && (
              <div 
                className={`badge ${getHealthColorClass(healthScore.score)}`}
                style={{ 
                  padding: "0.5rem 0.75rem", 
                  borderRadius: "var(--radius-md)",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.375rem",
                  cursor: "help"
                }}
                title={`Health breakdown:\n- Avg complexity: ${healthScore.breakdown.avg_complexity}\n- Dead code count: ${healthScore.breakdown.dead_code_count}\n- Circular dependencies: ${healthScore.breakdown.circular_dependencies}`}
              >
                <Sparkles size={14} />
                <span style={{ fontSize: "0.85rem", fontWeight: 700 }}>Health: {healthScore.score}/100</span>
              </div>
            )}
          </div>
        )}

        {/* Global search component */}
        {repoData && !loading && (
          <div ref={searchContainerRef} style={{ position: "relative", width: "240px" }}>
            <Search size={16} style={{
              position: "absolute",
              left: "10px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text-muted)"
            }} />
            <input
              type="text"
              placeholder="Search functions..."
              className="form-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchQuery.trim() && setSearchDropdownOpen(true)}
              style={{ paddingLeft: "2.2rem", height: "40px", fontSize: "0.85rem" }}
            />
            {searchDropdownOpen && searchResults.length > 0 && (
              <div style={{
                position: "absolute",
                top: "45px",
                right: 0,
                width: "300px",
                backgroundColor: "var(--bg-secondary)",
                border: "1px solid var(--border-color)",
                borderRadius: "var(--radius-md)",
                boxShadow: "var(--shadow-lg)",
                maxHeight: "260px",
                overflowY: "auto",
                zIndex: 100
              }}>
                {searchResults.map((result) => (
                  <div 
                    key={result.id} 
                    onClick={() => handleSearchPick(result.id)}
                    style={{
                      padding: "0.6rem 0.8rem",
                      cursor: "pointer",
                      borderBottom: "1px solid var(--border-color)",
                      fontSize: "0.85rem",
                      transition: "var(--transition)"
                    }}
                    className="search-item"
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = "var(--bg-tertiary)"}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                  >
                    <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{result.name}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {result.file}:{result.line}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Workspace Layout */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        
        {/* Left Side: Graph Area & Dynamic Details Panel */}
        <div style={{ 
          flex: 1, 
          display: "flex", 
          flexDirection: "column", 
          position: "relative",
          borderRight: "1px solid var(--border-color)",
          height: "100%"
        }}>
          {loading ? (
            <div style={{ padding: "2rem", flex: 1 }}>
              <SkeletonGraph />
            </div>
          ) : repoData ? (
            <div style={{ flex: 1, position: "relative" }}>
              <GraphView 
                graphData={repoData.graph} 
                analytics={repoData.analytics}
                onNodeSelect={handleNodeSelect}
                selectedNodeId={selectedNodeId}
              />

              {/* Float complexity legend overlay */}
              <div style={{
                position: "absolute",
                bottom: "1.5rem",
                left: "1.5rem",
                backgroundColor: "var(--bg-card)",
                padding: "0.75rem 1rem",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border-color)",
                boxShadow: "var(--shadow-md)",
                display: "flex",
                flexDirection: "column",
                gap: "0.375rem",
                fontSize: "0.75rem",
                zIndex: 10,
                pointerEvents: "none"
              }}>
                <div style={{ fontWeight: 600, color: "var(--text-primary)", marginBottom: "0.25rem" }}>Graph Legend</div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <div style={{ width: "30px", height: "12px", background: "hsl(120, 80%, 96%)", border: "1px solid hsl(120, 80%, 40%)", borderRadius: "2px" }} />
                  <span>Simple Complexity</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <div style={{ width: "30px", height: "12px", background: "hsl(0, 80%, 96%)", border: "1px solid hsl(0, 80%, 40%)", borderRadius: "2px" }} />
                  <span>High Complexity</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <div style={{ width: "30px", height: "12px", background: "var(--bg-tertiary)", border: "1.5px dashed var(--text-muted)", borderRadius: "2px" }} />
                  <span>Dead / Uncalled Code</span>
                </div>
              </div>
            </div>
          ) : (
            <div style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              padding: "3rem",
              textAlign: "center",
              gap: "1.5rem"
            }}>
              <div style={{
                backgroundColor: "var(--primary-light)",
                color: "var(--primary)",
                width: "64px",
                height: "64px",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}>
                <GitFork size={32} />
              </div>
              <div>
                <h2 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Visualize Your Code Dependencies</h2>
                <p style={{ color: "var(--text-secondary)", maxWidth: "460px", margin: "0 auto" }}>
                  Input a public repository link at the top to build a visual, interactive dependency network with complexity analytics and AI walkthroughs.
                </p>
              </div>
            </div>
          )}

          {/* Bottom Overlay Slide-up panel for selected Node details */}
          {selectedNodeDetails && (
            <div style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: "var(--bg-card)",
              borderTop: "1px solid var(--border-color)",
              boxShadow: "0 -4px 20px rgba(0, 0, 0, 0.08)",
              padding: "1.5rem",
              maxHeight: "350px",
              overflowY: "auto",
              zIndex: 40,
              display: "flex",
              flexDirection: "column",
              gap: "1rem"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <h3 style={{ fontSize: "1.25rem", fontWeight: 700, fontFamily: "var(--font-display)" }}>
                      {selectedNodeDetails.name}
                    </h3>
                    
                    {selectedNodeDetails.isDead && (
                      <span className="badge badge-danger">Dead Code</span>
                    )}

                    <span style={{ fontSize: "0.85rem", padding: "0.25rem 0.5rem", borderRadius: "4px", backgroundColor: "var(--bg-tertiary)", color: "var(--text-secondary)" }}>
                      Complexity: {selectedNodeDetails.complexity}
                    </span>
                  </div>
                  
                  <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.25rem", display: "flex", gap: "0.5rem" }}>
                    <span><strong>File:</strong> {selectedNodeDetails.file}</span>
                    <span>•</span>
                    <span><strong>Line:</strong> {selectedNodeDetails.line}</span>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <button 
                    onClick={() => setIsBookmarking(!isBookmarking)}
                    title="Bookmark this function"
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "var(--primary)",
                      padding: "0.5rem",
                      borderRadius: "50%",
                      backgroundColor: isBookmarking ? "var(--primary-light)" : "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "var(--transition)"
                    }}
                  >
                    <Bookmark size={18} />
                  </button>
                  
                  <button 
                    onClick={() => { setSelectedNodeId(null); setSelectedNodeDetails(null); }}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "var(--text-muted)",
                      padding: "0.5rem",
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Bookmark note editor slide down */}
              {isBookmarking && (
                <form onSubmit={handleAddBookmark} style={{
                  backgroundColor: "var(--bg-primary)",
                  padding: "1rem",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border-color)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.75rem"
                }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-secondary)" }}>Add Bookmark Note</div>
                  <input
                    type="text"
                    placeholder="Enter an optional reference note for this bookmark..."
                    className="form-input"
                    value={bookmarkNote}
                    onChange={(e) => setBookmarkNote(e.target.value)}
                    style={{ fontSize: "0.85rem" }}
                    disabled={bookmarkLoading}
                  />
                  <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
                    <button 
                      type="button" 
                      onClick={() => setIsBookmarking(false)} 
                      className="btn btn-secondary"
                      style={{ padding: "0.3rem 0.8rem", fontSize: "0.8rem" }}
                      disabled={bookmarkLoading}
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary"
                      style={{ padding: "0.3rem 0.8rem", fontSize: "0.8rem" }}
                      disabled={bookmarkLoading}
                    >
                      {bookmarkLoading ? "Saving..." : "Save Bookmark"}
                    </button>
                  </div>
                </form>
              )}

              {/* Summary details */}
              <div style={{
                backgroundColor: "var(--bg-tertiary)",
                padding: "1rem",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border-color)",
                fontSize: "0.9rem",
                lineHeight: "1.5",
                color: "var(--text-primary)"
              }}>
                {summaryLoading ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <div className="skeleton" style={{ height: "12px", width: "100%", borderRadius: "var(--radius-sm)" }}></div>
                    <div className="skeleton" style={{ height: "12px", width: "95%", borderRadius: "var(--radius-sm)" }}></div>
                    <div className="skeleton" style={{ height: "12px", width: "60%", borderRadius: "var(--radius-sm)" }}></div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "0.375rem" }}>AI Summary</div>
                    <p>{summary}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Tabbed AI & analytics control panels */}
        <div style={{
          width: "380px",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          backgroundColor: "var(--bg-secondary)",
          flexShrink: 0
        }}>
          {/* Tab Selection */}
          <div style={{
            display: "flex",
            borderBottom: "1px solid var(--border-color)",
            backgroundColor: "var(--bg-primary)"
          }}>
            {[
              { id: "insights", label: "Insights", icon: List },
              { id: "chat", label: "Chat", icon: MessageSquare },
              { id: "tour", label: "Tour", icon: Map },
              { id: "readme", label: "README", icon: BookOpen }
            ].map(tab => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "0.25rem",
                    padding: "0.75rem 0.25rem",
                    border: "none",
                    borderBottom: isActive ? "2px solid var(--primary)" : "2px solid transparent",
                    background: "none",
                    cursor: "pointer",
                    color: isActive ? "var(--primary)" : "var(--text-muted)",
                    fontWeight: isActive ? 600 : 500,
                    fontSize: "0.75rem",
                    transition: "var(--transition)"
                  }}
                >
                  <TabIcon size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab content area */}
          <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>
            {loading ? (
              <SkeletonSidebar />
            ) : !repoData ? (
              <div style={{
                padding: "3rem 1.5rem",
                textAlign: "center",
                color: "var(--text-muted)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "0.75rem"
              }}>
                <Info size={32} />
                <p style={{ fontSize: "0.85rem" }}>Select a repository to see AI companion options.</p>
              </div>
            ) : (
              <>
                {/* 1. INSIGHTS TAB */}
                {activeTab === "insights" && (
                  <div style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                    
                    {/* Bookmarks Section */}
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                        <Star size={16} style={{ color: "var(--warning)" }} />
                        <h4 style={{ fontSize: "0.95rem", fontWeight: 700 }}>Bookmarks ({bookmarks.length})</h4>
                      </div>
                      
                      {bookmarks.length === 0 ? (
                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", padding: "0.5rem", backgroundColor: "var(--bg-primary)", borderRadius: "var(--radius-sm)", border: "1px dashed var(--border-color)" }}>
                          No bookmarked nodes. Click bookmark on a node summary.
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                          {bookmarks.map((bm) => (
                            <div 
                              key={bm.id} 
                              onClick={() => handleNodeSelect(bm.function_id)}
                              style={{
                                padding: "0.6rem 0.8rem",
                                borderRadius: "var(--radius-sm)",
                                backgroundColor: "var(--bg-primary)",
                                border: "1px solid var(--border-color)",
                                cursor: "pointer",
                                position: "relative",
                                display: "flex",
                                flexDirection: "column",
                                gap: "0.25rem",
                                transition: "var(--transition)"
                              }}
                              onMouseOver={(e) => e.currentTarget.style.borderColor = "var(--primary)"}
                              onMouseOut={(e) => e.currentTarget.style.borderColor = "var(--border-color)"}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <span style={{ fontWeight: 600, fontSize: "0.85rem" }}>{bm.function_name}</span>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); handleDeleteBookmark(bm.id); }}
                                  style={{
                                    border: "none",
                                    background: "none",
                                    color: "var(--danger)",
                                    cursor: "pointer",
                                    fontSize: "0.75rem",
                                    padding: "0.25rem"
                                  }}
                                >
                                  Remove
                                </button>
                              </div>
                              {bm.note && (
                                <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontStyle: "italic" }}>
                                  Note: {bm.note}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Circular Dependencies */}
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                        <AlertTriangle size={16} style={{ color: "var(--danger)" }} />
                        <h4 style={{ fontSize: "0.95rem", fontWeight: 700 }}>Circular Dependencies</h4>
                      </div>
                      
                      {!repoData.analytics?.circular_dependencies || repoData.analytics.circular_dependencies.length === 0 ? (
                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", padding: "0.5rem", backgroundColor: "var(--bg-primary)", borderRadius: "var(--radius-sm)" }}>
                          No circular loops detected in this codebase.
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                          {repoData.analytics.circular_dependencies.map((cycle, idx) => (
                            <div 
                              key={idx} 
                              style={{
                                border: "1px solid var(--danger)",
                                backgroundColor: "rgba(239, 68, 68, 0.04)",
                                padding: "0.6rem 0.8rem",
                                borderRadius: "var(--radius-sm)",
                                fontSize: "0.8rem"
                              }}
                            >
                              <div style={{ fontWeight: 600, color: "var(--danger)", marginBottom: "0.25rem" }}>Dependency Loop #{idx + 1}</div>
                              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.25rem", color: "var(--text-secondary)" }}>
                                {cycle.map((node, cidx) => (
                                  <React.Fragment key={cidx}>
                                    <span 
                                      onClick={() => {
                                        const match = repoData.graph.nodes.find(n => n.label === node);
                                        if (match) handleNodeSelect(match.id);
                                      }}
                                      style={{ 
                                        fontWeight: 600, 
                                        color: "var(--text-primary)", 
                                        cursor: "pointer",
                                        textDecoration: "underline"
                                      }}
                                    >
                                      {node}
                                    </span>
                                    {cidx < cycle.length - 1 && <ArrowRight size={10} />}
                                  </React.Fragment>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Most Called Functions */}
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                        <Code size={16} style={{ color: "var(--primary)" }} />
                        <h4 style={{ fontSize: "0.95rem", fontWeight: 700 }}>Most Called (Coupling)</h4>
                      </div>
                      
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
                        {(repoData.analytics?.most_called || []).slice(0, 5).map((fn, idx) => (
                          <div 
                            key={idx}
                            onClick={() => handleNodeSelect(fn.id || `${fn.file}::${fn.name}`)}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              fontSize: "0.8rem",
                              padding: "0.4rem 0.6rem",
                              backgroundColor: "var(--bg-primary)",
                              borderRadius: "var(--radius-sm)",
                              cursor: "pointer"
                            }}
                            onMouseOver={(e) => e.currentTarget.style.backgroundColor = "var(--bg-tertiary)"}
                            onMouseOut={(e) => e.currentTarget.style.backgroundColor = "var(--bg-primary)"}
                          >
                            <span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {fn.name}
                            </span>
                            <span style={{ flexShrink: 0, padding: "0.15rem 0.4rem", borderRadius: "10px", backgroundColor: "var(--primary-light)", color: "var(--primary)", fontSize: "0.7rem", fontWeight: 600 }}>
                              {fn.called_by_count} references
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Largest Functions */}
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                        <Code size={16} style={{ color: "var(--secondary)" }} />
                        <h4 style={{ fontSize: "0.95rem", fontWeight: 700 }}>Largest Functions (Size)</h4>
                      </div>
                      
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
                        {(repoData.analytics?.largest_functions || []).slice(0, 5).map((fn, idx) => (
                          <div 
                            key={idx}
                            onClick={() => handleNodeSelect(fn.id || `${fn.file}::${fn.name}`)}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              fontSize: "0.8rem",
                              padding: "0.4rem 0.6rem",
                              backgroundColor: "var(--bg-primary)",
                              borderRadius: "var(--radius-sm)",
                              cursor: "pointer"
                            }}
                            onMouseOver={(e) => e.currentTarget.style.backgroundColor = "var(--bg-tertiary)"}
                            onMouseOut={(e) => e.currentTarget.style.backgroundColor = "var(--bg-primary)"}
                          >
                            <span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {fn.name}
                            </span>
                            <span style={{ flexShrink: 0, padding: "0.15rem 0.4rem", borderRadius: "10px", backgroundColor: "rgba(99, 102, 241, 0.1)", color: "var(--secondary)", fontSize: "0.7rem", fontWeight: 600 }}>
                              {fn.line_count} lines
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. CHAT TAB */}
                {activeTab === "chat" && (
                  <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
                    
                    {/* Message Log */}
                    <div style={{ flex: 1, padding: "1rem", overflowY: "auto", display: "flex", flexDirection: "column", gap: "1rem" }}>
                      {chatHistory.length === 0 && (
                        <div style={{
                          padding: "2rem 1rem",
                          textAlign: "center",
                          color: "var(--text-muted)",
                          fontSize: "0.85rem",
                          lineHeight: "1.5",
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.5rem"
                        }}>
                          <Sparkles size={24} style={{ color: "var(--primary)", alignSelf: "center" }} />
                          <p>Ask anything about this repository's logical structures. For example:</p>
                          <div style={{ fontStyle: "italic", fontSize: "0.8rem", padding: "0.5rem", background: "var(--bg-primary)", borderRadius: "4px" }}>
                            "What are the main entry points?" or "Explain how authentication flows."
                          </div>
                        </div>
                      )}

                      {chatHistory.map((msg, idx) => (
                        <div 
                          key={idx} 
                          style={{
                            alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                            maxWidth: "85%",
                            padding: "0.75rem 1rem",
                            borderRadius: "var(--radius-md)",
                            backgroundColor: msg.role === "user" ? "var(--primary)" : "var(--bg-primary)",
                            color: msg.role === "user" ? "#ffffff" : "var(--text-primary)",
                            border: msg.role === "user" ? "none" : "1px solid var(--border-color)",
                            boxShadow: "var(--shadow-sm)"
                          }}
                        >
                          <div className="markdown-body" style={{ fontSize: "0.85rem" }}>
                            {msg.role === "user" ? (
                              <p style={{ margin: 0 }}>{msg.text}</p>
                            ) : (
                              <ReactMarkdown>{msg.text}</ReactMarkdown>
                            )}
                          </div>
                          
                          {msg.sources && msg.sources.length > 0 && (
                            <div style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: "0.25rem",
                              marginTop: "0.5rem",
                              borderTop: "1px dashed var(--border-color)",
                              paddingTop: "0.375rem"
                            }}>
                              <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>Sources:</span>
                              {msg.sources.map((src, sidx) => (
                                <span 
                                  key={sidx}
                                  onClick={() => {
                                    const match = repoData.graph.nodes.find(n => n.label === src);
                                    if (match) handleNodeSelect(match.id);
                                  }}
                                  style={{
                                    fontSize: "0.7rem",
                                    padding: "0.1rem 0.3rem",
                                    borderRadius: "3px",
                                    backgroundColor: "var(--bg-tertiary)",
                                    color: "var(--primary)",
                                    cursor: "pointer",
                                    textDecoration: "underline"
                                  }}
                                >
                                  {src}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}

                      {chatLoading && (
                        <div style={{
                          alignSelf: "flex-start",
                          maxWidth: "80%",
                          padding: "0.75rem 1rem",
                          borderRadius: "var(--radius-md)",
                          backgroundColor: "var(--bg-primary)",
                          color: "var(--text-muted)",
                          border: "1px solid var(--border-color)",
                          fontStyle: "italic",
                          fontSize: "0.85rem"
                        }}>
                          AI is thinking...
                        </div>
                      )}
                      
                      <div ref={chatBottomRef} />
                    </div>

                    {/* Input Row */}
                    <form onSubmit={handleChatSubmit} style={{
                      padding: "0.75rem 1rem",
                      backgroundColor: "var(--bg-primary)",
                      borderTop: "1px solid var(--border-color)",
                      display: "flex",
                      gap: "0.5rem"
                    }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Ask a question..."
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        style={{ height: "38px", fontSize: "0.85rem" }}
                        disabled={chatLoading}
                      />
                      <button 
                        type="submit" 
                        className="btn btn-primary" 
                        style={{ width: "38px", height: "38px", padding: 0, flexShrink: 0 }}
                        disabled={chatLoading || !chatInput.trim()}
                      >
                        <Send size={16} />
                      </button>
                    </form>
                  </div>
                )}

                {/* 3. CODE TOUR TAB */}
                {activeTab === "tour" && (
                  <div style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                    
                    {!tourData && !tourLoading && (
                      <div style={{ textAlign: "center", padding: "1.5rem 0", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
                        <Map size={36} style={{ color: "var(--text-muted)" }} />
                        <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                          Let Gemini generate a guided structural walkthrough tracking logical entry points.
                        </p>
                        <button onClick={generateTour} className="btn btn-primary" style={{ gap: "0.375rem" }}>
                          <Play size={14} />
                          <span>Generate Code Tour</span>
                        </button>
                      </div>
                    )}

                    {tourLoading && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                        <div className="skeleton" style={{ height: "36px", width: "100%", borderRadius: "var(--radius-sm)" }}></div>
                        <div className="skeleton" style={{ height: "15px", width: "100%", borderRadius: "var(--radius-sm)" }}></div>
                        <div className="skeleton" style={{ height: "15px", width: "90%", borderRadius: "var(--radius-sm)" }}></div>
                        <div className="skeleton" style={{ height: "15px", width: "40%", borderRadius: "var(--radius-sm)" }}></div>
                      </div>
                    )}

                    {tourData && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                        
                        {/* Tour navigation bar */}
                        <div style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          backgroundColor: "var(--bg-primary)",
                          padding: "0.5rem 0.75rem",
                          borderRadius: "var(--radius-md)",
                          border: "1px solid var(--border-color)"
                        }}>
                          <button 
                            onClick={handlePrevStop} 
                            disabled={currentTourStopIndex <= 0}
                            style={{ border: "none", background: "none", cursor: "pointer", color: "var(--primary)" }}
                          >
                            <ChevronLeft size={20} />
                          </button>
                          
                          <span style={{ fontSize: "0.85rem", fontWeight: 700 }}>
                            Stop {currentTourStopIndex + 1} of {tourData.stops.length}
                          </span>
                          
                          <button 
                            onClick={handleNextStop} 
                            disabled={currentTourStopIndex >= tourData.stops.length - 1}
                            style={{ border: "none", background: "none", cursor: "pointer", color: "var(--primary)" }}
                          >
                            <ChevronRight size={20} />
                          </button>
                        </div>

                        {/* Current stop details */}
                        {currentTourStopIndex >= 0 && currentTourStopIndex < tourData.stops.length && (
                          <div 
                            onClick={() => highlightStop(tourData.stops[currentTourStopIndex])}
                            style={{
                              padding: "1rem",
                              borderRadius: "var(--radius-md)",
                              backgroundColor: "var(--bg-primary)",
                              border: "1.5px solid var(--primary)",
                              cursor: "pointer",
                              display: "flex",
                              flexDirection: "column",
                              gap: "0.25rem"
                            }}
                          >
                            <div style={{ fontWeight: 700, color: "var(--primary)", fontSize: "0.9rem" }}>
                              {tourData.stops[currentTourStopIndex].name}
                            </div>
                            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                              {tourData.stops[currentTourStopIndex].file}:{tourData.stops[currentTourStopIndex].line}
                            </div>
                            <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "0.375rem", fontStyle: "italic" }}>
                              (Click card to locate and focus on graph node)
                            </p>
                          </div>
                        )}

                        {/* Narrative summary */}
                        <div style={{
                          backgroundColor: "var(--bg-primary)",
                          padding: "1rem",
                          borderRadius: "var(--radius-md)",
                          border: "1px solid var(--border-color)",
                          fontSize: "0.85rem",
                          lineHeight: "1.6"
                        }}>
                          <div style={{ fontWeight: 700, marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                            <BookOpen size={14} style={{ color: "var(--primary)" }} />
                            <span>Tour Guide Narrative</span>
                          </div>
                          <div className="markdown-body">
                            <ReactMarkdown>{tourData.narrative}</ReactMarkdown>
                          </div>
                        </div>

                        <button onClick={generateTour} className="btn btn-secondary" style={{ fontSize: "0.8rem", padding: "0.5rem" }}>
                          Regenerate Tour
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 4. README TAB */}
                {activeTab === "readme" && (
                  <div style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                    
                    {!readmeData && !readmeLoading && (
                      <div style={{ textAlign: "center", padding: "1.5rem 0", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
                        <BookOpen size={36} style={{ color: "var(--text-muted)" }} />
                        <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                          Generate a draft README.md document synthesizing repository components, features, and code quality rankings.
                        </p>
                        <button onClick={generateReadme} className="btn btn-primary" style={{ gap: "0.375rem" }}>
                          <Sparkles size={14} />
                          <span>Generate README</span>
                        </button>
                      </div>
                    )}

                    {readmeLoading && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                        <div className="skeleton" style={{ height: "40px", width: "100%", borderRadius: "var(--radius-sm)" }}></div>
                        <div className="skeleton" style={{ height: "15px", width: "100%", borderRadius: "var(--radius-sm)" }}></div>
                        <div className="skeleton" style={{ height: "15px", width: "95%", borderRadius: "var(--radius-sm)" }}></div>
                        <div className="skeleton" style={{ height: "15px", width: "80%", borderRadius: "var(--radius-sm)" }}></div>
                      </div>
                    )}

                    {readmeData && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                        <div style={{ display: "flex", gap: "0.5rem" }}>
                          <button 
                            onClick={copyToClipboard} 
                            className="btn btn-primary"
                            style={{ flex: 1, gap: "0.375rem", fontSize: "0.8rem", padding: "0.5rem" }}
                          >
                            <Clipboard size={14} />
                            <span>Copy Markdown</span>
                          </button>
                          
                          <button 
                            onClick={generateReadme} 
                            className="btn btn-secondary"
                            style={{ fontSize: "0.8rem", padding: "0.5rem" }}
                          >
                            Re-generate
                          </button>
                        </div>

                        <div style={{
                          backgroundColor: "var(--bg-primary)",
                          padding: "1.25rem 1rem",
                          borderRadius: "var(--radius-md)",
                          border: "1px solid var(--border-color)",
                          maxHeight: "450px",
                          overflowY: "auto"
                        }}>
                          <div className="markdown-body" style={{ fontSize: "0.825rem" }}>
                            <ReactMarkdown>{readmeData}</ReactMarkdown>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default Analyze;
