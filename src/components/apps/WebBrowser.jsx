import { useState, useRef, useCallback, useEffect } from "react";
import {
  ArrowLeft, ArrowRight, RefreshCw, X, Plus, Home, Bookmark, BookmarkCheck,
  Star, History, Shield, Lock, Globe, Search,
} from "lucide-react";

const DEFAULT_BOOKMARKS = [
  { title: "Debian", url: "https://www.debian.org", icon: "🐧" },
  { title: "GitHub", url: "https://github.com", icon: "🐙" },
  { title: "MDN Web Docs", url: "https://developer.mozilla.org", icon: "📚" },
  { title: "Stack Overflow", url: "https://stackoverflow.com", icon: "💬" },
  { title: "Wikipedia", url: "https://en.wikipedia.org", icon: "📖" },
  { title: "Linux Kernel", url: "https://kernel.org", icon: "🐧" },
];

const SEARCH_ENGINES = {
  google: "https://www.google.com/search?q=",
  bing: "https://www.bing.com/search?q=",
  duckduckgo: "https://duckduckgo.com/?q=",
};

function isUrl(str) {
  return /^https?:\/\//i.test(str) || /^[a-z0-9-]+\.[a-z]{2,}/i.test(str);
}

function normalizeUrl(str) {
  if (/^https?:\/\//i.test(str)) return str;
  if (/^[a-z0-9-]+\.[a-z]{2,}/i.test(str)) return "https://" + str;
  return SEARCH_ENGINES.google + encodeURIComponent(str);
}

// ── AI-POWERED BROWSER PAGE ──
// Uses the Anthropic API with web_search tool to fetch real content

async function fetchPageContent(url) {
  // Determine if this is a search or a direct URL visit
  const isSearch = url.includes("google.com/search") || url.includes("bing.com/search") || url.includes("duckduckgo.com/?q=");
  let prompt;
  if (isSearch) {
    let q = "";
    try { q = decodeURIComponent(new URL(url).searchParams.get("q") || ""); } catch {}
    prompt = `You are a web browser rendering search results. The user searched for: "${q}"

Use the web_search tool to search for "${q}" and return ONLY a JSON object (no markdown, no backticks) with this exact structure:
{
  "type": "search",
  "query": "${q}",
  "results": [
    { "title": "...", "url": "...", "snippet": "...", "favicon": "🌐" },
    ...up to 8 results
  ]
}

Use real search results. Each result must have a real title, real URL, and a useful snippet.`;
  } else {
    let hostname = "";
    try { hostname = new URL(url).hostname; } catch {}
    prompt = `You are a web browser rendering a webpage. The user is visiting: ${url}

Use the web_search tool to find current information about this page/site. Then return ONLY a JSON object (no markdown, no backticks) with this exact structure:
{
  "type": "page",
  "url": "${url}",
  "title": "Page title here",
  "favicon": "appropriate single emoji",
  "themeColor": "#hexcolor matching the site brand",
  "sections": [
    { "heading": "Section heading", "body": "Paragraph of real content about this page..." },
    ...2-4 sections of real content
  ],
  "links": ["link1", "link2", "link3", "link4", "link5"]
}

Provide real, accurate, up-to-date content for ${hostname}. Use the web_search tool to get current information.`;
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1500,
      tools: [{ type: "web_search_20250305", name: "web_search" }],
      messages: [{ role: "user", content: prompt }],
    }),
  });

  const data = await response.json();
  if (!data.content) throw new Error("No response");

  // Extract text from all content blocks (handles tool_use + text)
  const textBlock = data.content.filter(b => b.type === "text").map(b => b.text).join("");
  if (!textBlock) throw new Error("No text content");

  // Strip any markdown code fences if present
  const clean = textBlock.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  return JSON.parse(clean);
}

function BrowserPage({ url, onNavigate, onTitleChange }) {
  const [state, setState] = useState({ status: "loading", data: null, error: null });
  const abortRef = useRef(null);

  useEffect(() => {
    if (abortRef.current) abortRef.current = false;
    setState({ status: "loading", data: null, error: null });

    let alive = true;
    abortRef.current = true;

    fetchPageContent(url)
      .then(data => {
        if (!alive) return;
        setState({ status: "done", data, error: null });
        if (data.title && onTitleChange) onTitleChange(data.title);
        else if (data.query && onTitleChange) onTitleChange(`Search: ${data.query}`);
      })
      .catch(err => {
        if (!alive) return;
        setState({ status: "error", data: null, error: err.message });
      });

    return () => { alive = false; };
  }, [url]);

  // Loading state
  if (state.status === "loading") {
    let label = url;
    try { label = new URL(url).hostname; } catch {}
    return (
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#fff", gap: 20 }}>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}} @keyframes pulse{0%,100%{opacity:0.5}50%{opacity:1}}`}</style>
        <div style={{ width: 44, height: 44, border: "3px solid #e8eaed", borderTop: "3px solid #1a73e8", borderRadius: "50%", animation: "spin 0.75s linear infinite" }} />
        <div style={{ textAlign: "center" }}>
          <div style={{ color: "#202124", fontSize: "0.95rem", fontWeight: 500, marginBottom: 4 }}>Loading {label}</div>
          <div style={{ color: "#5f6368", fontSize: "0.78rem", animation: "pulse 1.5s ease infinite" }}>Fetching live content via AI...</div>
        </div>
      </div>
    );
  }

  // Error state
  if (state.status === "error") {
    return (
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#fff", gap: 16, padding: 32 }}>
        <div style={{ fontSize: "3rem" }}>⚠️</div>
        <div style={{ fontSize: "1.1rem", fontWeight: 600, color: "#333" }}>Unable to load page</div>
        <div style={{ color: "#666", fontSize: "0.85rem", textAlign: "center", maxWidth: 380 }}>{state.error}</div>
        <button onClick={() => setState({ status: "loading", data: null, error: null })} style={{ padding: "8px 20px", background: "#1a73e8", color: "white", border: "none", borderRadius: 4, cursor: "pointer" }}>Retry</button>
      </div>
    );
  }

  const { data } = state;

  // ── SEARCH RESULTS PAGE ──
  if (data.type === "search") {
    return (
      <div style={{ flex: 1, overflow: "auto", background: "#fff", fontFamily: "Arial, sans-serif" }}>
        {/* Google-style header */}
        <div style={{ padding: "16px 24px 12px", borderBottom: "1px solid #e8eaed", display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ fontSize: "1.6rem", fontWeight: 700, letterSpacing: -1 }}>
            <span style={{ color: "#4285f4" }}>G</span>
            <span style={{ color: "#ea4335" }}>o</span>
            <span style={{ color: "#fbbc05" }}>o</span>
            <span style={{ color: "#4285f4" }}>g</span>
            <span style={{ color: "#34a853" }}>l</span>
            <span style={{ color: "#ea4335" }}>e</span>
          </div>
          <div style={{ flex: 1, background: "#f1f3f4", borderRadius: 24, padding: "8px 16px", display: "flex", alignItems: "center", gap: 8, maxWidth: 640 }}>
            <Search size={16} color="#5f6368" />
            <span style={{ color: "#202124", fontSize: "0.9rem" }}>{data.query}</span>
          </div>
        </div>
        {/* Tab bar */}
        <div style={{ padding: "6px 24px 0", borderBottom: "1px solid #e8eaed", display: "flex", gap: 24 }}>
          {["All", "Images", "News", "Videos", "Maps"].map((t, i) => (
            <div key={t} style={{ padding: "6px 2px 8px", fontSize: "0.82rem", color: i === 0 ? "#1a73e8" : "#5f6368", borderBottom: i === 0 ? "3px solid #1a73e8" : "3px solid transparent", cursor: "pointer" }}>{t}</div>
          ))}
        </div>
        {/* Results */}
        <div style={{ padding: "16px 24px", maxWidth: 720 }}>
          <div style={{ fontSize: "0.78rem", color: "#5f6368", marginBottom: 16 }}>About {(data.results?.length || 0) * 140000000} results</div>
          {(data.results || []).map((r, i) => (
            <div key={i} style={{ marginBottom: 28 }}>
              {/* URL + favicon */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                <div style={{ width: 18, height: 18, background: "#f1f3f4", borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem" }}>{r.favicon || "🌐"}</div>
                <div style={{ fontSize: "0.78rem", color: "#202124" }}>{r.url}</div>
              </div>
              {/* Title */}
              <div
                onClick={() => onNavigate && onNavigate(r.url.startsWith("http") ? r.url : "https://" + r.url)}
                style={{ fontSize: "1.05rem", color: "#1a0dab", fontWeight: 400, cursor: "pointer", lineHeight: 1.3, marginBottom: 4 }}
                onMouseEnter={e => e.target.style.textDecoration = "underline"}
                onMouseLeave={e => e.target.style.textDecoration = "none"}
              >{r.title}</div>
              {/* Snippet */}
              <div style={{ fontSize: "0.85rem", color: "#4d5156", lineHeight: 1.55 }}>{r.snippet}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── REGULAR PAGE ──
  const themeColor = data.themeColor || "#1a73e8";
  return (
    <div style={{ flex: 1, overflow: "auto", background: "#fff", fontFamily: "Arial, sans-serif" }}>
      {/* Site header */}
      <div style={{ background: themeColor, padding: "22px 32px", color: "white" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
          <div style={{ fontSize: "1.8rem" }}>{data.favicon || "🌐"}</div>
          <div>
            <div style={{ fontSize: "1.2rem", fontWeight: 700 }}>{data.title || data.url}</div>
            <div style={{ fontSize: "0.78rem", opacity: 0.8, marginTop: 2 }}>{data.url}</div>
          </div>
        </div>
      </div>
      {/* Nav links */}
      {data.links?.length > 0 && (
        <div style={{ background: "rgba(0,0,0,0.04)", borderBottom: "1px solid #e8eaed", padding: "0 32px", display: "flex", gap: 0 }}>
          {data.links.map(link => (
            <div key={link} style={{ padding: "10px 16px", fontSize: "0.82rem", color: themeColor, cursor: "pointer", fontWeight: 500, borderBottom: "2px solid transparent" }}
              onMouseEnter={e => { e.currentTarget.style.borderBottomColor = themeColor; e.currentTarget.style.background = "rgba(0,0,0,0.03)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderBottomColor = "transparent"; e.currentTarget.style.background = ""; }}
            >{link}</div>
          ))}
        </div>
      )}
      {/* Sections */}
      <div style={{ padding: "28px 32px", maxWidth: 860 }}>
        {(data.sections || []).map((section, i) => (
          <div key={i} style={{ marginBottom: 28 }}>
            {section.heading && (
              <h2 style={{ fontSize: "1.15rem", fontWeight: 600, color: "#202124", margin: "0 0 10px 0", paddingBottom: 6, borderBottom: i === 0 ? `3px solid ${themeColor}` : "1px solid #e8eaed" }}>{section.heading}</h2>
            )}
            <p style={{ fontSize: "0.92rem", lineHeight: 1.75, color: "#3c4043", margin: 0 }}>{section.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WebBrowser() {
  const [tabs, setTabs] = useState([
    { id: 1, url: "about:blank", title: "New Tab", loading: false, history: ["about:blank"], histIdx: 0 },
  ]);
  const [activeTab, setActiveTab] = useState(1);
  const [urlInput, setUrlInput] = useState("");
  const [bookmarks, setBookmarks] = useState(DEFAULT_BOOKMARKS);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [browserHistory, setBrowserHistory] = useState([]);
  const [searchEngine, setSearchEngine] = useState("google");
  const iframeRef = useRef(null);

  const currentTab = tabs.find((t) => t.id === activeTab);

  const navigate = useCallback((url, tabId = activeTab) => {
    const normalized = normalizeUrl(url);
    setTabs((prev) => prev.map((t) => {
      if (t.id !== tabId) return t;
      const newHistory = [...t.history.slice(0, t.histIdx + 1), normalized];
      return { ...t, url: normalized, loading: true, history: newHistory, histIdx: newHistory.length - 1, title: "Loading..." };
    }));
    setUrlInput(normalized);
    setBrowserHistory((h) => [{ url: normalized, title: url, time: new Date() }, ...h.slice(0, 99)]);
    setShowBookmarks(false);
    setShowHistory(false);
  }, [activeTab]);

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    navigate(urlInput);
  };

  const goBack = () => {
    setTabs((prev) => prev.map((t) => {
      if (t.id !== activeTab || t.histIdx <= 0) return t;
      const newIdx = t.histIdx - 1;
      const url = t.history[newIdx];
      setUrlInput(url);
      return { ...t, url, histIdx: newIdx, loading: true };
    }));
  };

  const goForward = () => {
    setTabs((prev) => prev.map((t) => {
      if (t.id !== activeTab || t.histIdx >= t.history.length - 1) return t;
      const newIdx = t.histIdx + 1;
      const url = t.history[newIdx];
      setUrlInput(url);
      return { ...t, url, histIdx: newIdx, loading: true };
    }));
  };

  const refresh = () => {
    setTabs((prev) => prev.map((t) => t.id === activeTab ? { ...t, loading: true } : t));
    if (iframeRef.current) {
      try { iframeRef.current.src = currentTab?.url; } catch {}
    }
  };

  const newTab = () => {
    const id = Date.now();
    setTabs((prev) => [...prev, { id, url: "about:blank", title: "New Tab", loading: false, history: ["about:blank"], histIdx: 0 }]);
    setActiveTab(id);
    setUrlInput("");
  };

  const closeTab = (tabId, e) => {
    e.stopPropagation();
    if (tabs.length === 1) { newTab(); }
    setTabs((prev) => prev.filter((t) => t.id !== tabId));
    if (activeTab === tabId) {
      const remaining = tabs.filter((t) => t.id !== tabId);
      if (remaining.length > 0) setActiveTab(remaining[remaining.length - 1].id);
    }
  };

  const toggleBookmark = () => {
    if (!currentTab) return;
    const existing = bookmarks.find((b) => b.url === currentTab.url);
    if (existing) {
      setBookmarks((b) => b.filter((bk) => bk.url !== currentTab.url));
    } else {
      setBookmarks((b) => [...b, { title: currentTab.title, url: currentTab.url, icon: "⭐" }]);
    }
  };

  const isBookmarked = bookmarks.some((b) => b.url === currentTab?.url);

  const onIframeLoad = (tabId) => {
    setTabs((prev) => prev.map((t) => {
      if (t.id !== tabId) return t;
      let title = t.url;
      try {
        const u = new URL(t.url);
        title = u.hostname.replace("www.", "");
      } catch {}
      return { ...t, loading: false, title };
    }));
  };

  return (
    <div className="web-browser" data-testid="web-browser-app" style={{ flexDirection: "column" }}>
      {/* Tab bar */}
      <div style={{ display: "flex", alignItems: "center", background: "#1a1a1a", borderBottom: "1px solid rgba(255,255,255,0.08)", overflowX: "auto", minHeight: 36 }}>
        {tabs.map((tab) => (
          <div
            key={tab.id}
            onClick={() => { setActiveTab(tab.id); setUrlInput(tab.url); }}
            style={{
              display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", cursor: "pointer",
              background: tab.id === activeTab ? "#2a2a2a" : "transparent",
              borderRight: "1px solid rgba(255,255,255,0.06)",
              minWidth: 120, maxWidth: 200, flexShrink: 0,
              borderTop: tab.id === activeTab ? "2px solid #3584e4" : "2px solid transparent",
            }}
            data-testid={`browser-tab-${tab.id}`}
          >
            <Globe size={12} color="#5e5c64" style={{ flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: "0.75rem", color: "white", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {tab.loading ? "Loading..." : tab.title}
            </span>
            <button
              onClick={(e) => closeTab(tab.id, e)}
              style={{ background: "none", border: "none", color: "#5e5c64", cursor: "pointer", padding: 2, borderRadius: 2, flexShrink: 0 }}
              data-testid={`browser-close-tab-${tab.id}`}
            ><X size={10} /></button>
          </div>
        ))}
        <button
          onClick={newTab}
          style={{ padding: "6px 10px", background: "none", border: "none", color: "#9a9996", cursor: "pointer", flexShrink: 0 }}
          data-testid="browser-new-tab"
        ><Plus size={14} /></button>
      </div>

      {/* Navigation bar */}
      <div className="browser-nav" style={{ gap: 6, padding: "6px 8px" }}>
        <button className="browser-nav-btn" onClick={goBack} disabled={!currentTab || currentTab.histIdx <= 0} data-testid="browser-back"><ArrowLeft size={16} /></button>
        <button className="browser-nav-btn" onClick={goForward} disabled={!currentTab || currentTab.histIdx >= (currentTab.history.length - 1)} data-testid="browser-forward"><ArrowRight size={16} /></button>
        <button className="browser-nav-btn" onClick={refresh} data-testid="browser-refresh"><RefreshCw size={14} /></button>
        <button className="browser-nav-btn" onClick={() => navigate("about:blank")} data-testid="browser-home"><Home size={14} /></button>

        {/* URL bar */}
        <form onSubmit={handleUrlSubmit} style={{ flex: 1, display: "flex", alignItems: "center", gap: 4, background: "rgba(255,255,255,0.06)", borderRadius: 20, padding: "4px 12px" }}>
          {currentTab?.url?.startsWith("https") ? <Lock size={12} color="#26a269" /> : <Globe size={12} color="#5e5c64" />}
          <input
            className="browser-url-input"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onFocus={(e) => e.target.select()}
            placeholder="Search or enter URL..."
            style={{ flex: 1, background: "none", border: "none", outline: "none", color: "white", fontSize: "0.8rem" }}
            data-testid="browser-url-input"
          />
          {urlInput && <button type="button" onClick={() => setUrlInput("")} style={{ background: "none", border: "none", color: "#5e5c64", cursor: "pointer", padding: 0 }}><X size={12} /></button>}
        </form>

        <button
          className="browser-nav-btn"
          onClick={toggleBookmark}
          style={{ color: isBookmarked ? "#f8e45c" : undefined }}
          title={isBookmarked ? "Remove Bookmark" : "Add Bookmark"}
          data-testid="browser-bookmark"
        >{isBookmarked ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}</button>
        <button className="browser-nav-btn" onClick={() => { setShowBookmarks(!showBookmarks); setShowHistory(false); }} style={{ color: showBookmarks ? "#3584e4" : undefined }} data-testid="browser-show-bookmarks"><Star size={14} /></button>
        <button className="browser-nav-btn" onClick={() => { setShowHistory(!showHistory); setShowBookmarks(false); }} style={{ color: showHistory ? "#3584e4" : undefined }} data-testid="browser-show-history"><History size={14} /></button>
        <button className="browser-nav-btn" title="Privacy Mode"><Shield size={14} /></button>
      </div>

      {/* Bookmarks bar */}
      <div className="browser-bookmarks-bar">
        {DEFAULT_BOOKMARKS.slice(0, 6).map((b) => (
          <button
            key={b.url}
            onClick={() => navigate(b.url)}
            style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px", background: "none", border: "none", color: "#9a9996", cursor: "pointer", fontSize: "0.7rem", borderRadius: 4, whiteSpace: "nowrap", flexShrink: 0 }}
          >
            <span>{b.icon}</span>{b.title}
          </button>
        ))}
      </div>

      {/* Main content */}
      <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        {showBookmarks && (
          <div style={{ position: "absolute", top: 0, right: 0, width: 280, height: "100%", background: "#1e1e1e", borderLeft: "1px solid rgba(255,255,255,0.08)", zIndex: 10, overflowY: "auto", padding: 12 }}>
            <div style={{ fontWeight: 600, color: "white", marginBottom: 12, fontSize: "0.875rem" }}>Bookmarks</div>
            {bookmarks.map((b) => (
              <button key={b.url} onClick={() => navigate(b.url)} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "8px 8px", background: "none", border: "none", color: "white", cursor: "pointer", borderRadius: 6, fontSize: "0.8rem", textAlign: "left" }}>
                <span>{b.icon}</span>
                <div>
                  <div>{b.title}</div>
                  <div style={{ fontSize: "0.65rem", color: "#5e5c64", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 200 }}>{b.url}</div>
                </div>
              </button>
            ))}
          </div>
        )}
        {showHistory && (
          <div style={{ position: "absolute", top: 0, right: 0, width: 280, height: "100%", background: "#1e1e1e", borderLeft: "1px solid rgba(255,255,255,0.08)", zIndex: 10, overflowY: "auto", padding: 12 }}>
            <div style={{ fontWeight: 600, color: "white", marginBottom: 12, fontSize: "0.875rem" }}>History</div>
            {browserHistory.length === 0 && <div style={{ fontSize: "0.75rem", color: "#5e5c64" }}>No history yet</div>}
            {browserHistory.map((h, i) => (
              <button key={i} onClick={() => navigate(h.url)} style={{ display: "flex", flexDirection: "column", width: "100%", padding: "6px 8px", background: "none", border: "none", color: "white", cursor: "pointer", borderRadius: 6, fontSize: "0.8rem", textAlign: "left" }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 240 }}>{h.url}</span>
                <span style={{ fontSize: "0.65rem", color: "#5e5c64" }}>{h.time.toLocaleTimeString()}</span>
              </button>
            ))}
          </div>
        )}

        {currentTab && (
          currentTab.url === "about:blank" ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 24, background: "#1a1a1a" }}>
              <div style={{ fontSize: "1.5rem", color: "#9a9996" }}>New Tab</div>
              <form onSubmit={handleUrlSubmit} style={{ display: "flex", gap: 8, width: "100%", maxWidth: 500, padding: "0 24px" }}>
                <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.08)", borderRadius: 24, padding: "10px 16px" }}>
                  <Search size={16} color="#5e5c64" />
                  <input
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="Search the web or enter a URL..."
                    style={{ flex: 1, background: "none", border: "none", outline: "none", color: "white", fontSize: "0.9rem" }}
                    autoFocus
                  />
                </div>
              </form>
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", maxWidth: 500, padding: "0 24px" }}>
                {DEFAULT_BOOKMARKS.map((b) => (
                  <button key={b.url} onClick={() => navigate(b.url)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "12px 16px", background: "rgba(255,255,255,0.06)", border: "none", borderRadius: 12, color: "white", cursor: "pointer", minWidth: 80 }}>
                    <span style={{ fontSize: "1.5rem" }}>{b.icon}</span>
                    <span style={{ fontSize: "0.75rem" }}>{b.title}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <BrowserPage url={currentTab.url} onNavigate={(url) => navigate(url)} onTitleChange={(title) => setTabs(prev => prev.map(t => t.id === activeTab ? { ...t, title, loading: false } : t))} />
          )
        )}
      </div>
    </div>
  );
}
