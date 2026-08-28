import { useState, useRef, useEffect } from "react";

// Backend base URL. Hosting env vars may still point at the retired Railway
// deployment, so stale Railway URLs are ignored in favour of the Lovable backend.
const DEFAULT_API_ORIGIN = "https://doc-whisperer-api.lovable.app";
const RAW_API_URL = (import.meta.env.VITE_API_URL || "").trim();
const API_ORIGIN = (!RAW_API_URL || /railway\.app/i.test(RAW_API_URL)
  ? DEFAULT_API_ORIGIN
  : RAW_API_URL).replace(/\/+$/, "");
// Public API routes live under /api/public on the Lovable backend.
const API_URL = `${API_ORIGIN}/api/public`;

function UploadIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}


function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

function FileIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

export default function App() {
  const [conversations, setConversations] = useState(() => {
    try {
      const saved = localStorage.getItem("docchat_conversations");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeConvId, setActiveConvId] = useState(() => {
    try {
      return localStorage.getItem("docchat_active_conv_id") || "";
    } catch {
      return "";
    }
  });

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Derive active conversation
  const activeConv = conversations.find(c => c.id === activeConvId);
  const session = activeConv ? activeConv.session : null;
  const messages = activeConv ? activeConv.messages : [];
  const suggestions = activeConv ? activeConv.suggestions : [
    "Summarize this document",
    "What are the key points?",
    "Find anything about pricing"
  ];

  const updateActiveConvMessages = (newMsgs) => {
    setConversations(prev => prev.map(c => {
      if (c.id === activeConvId) {
        return { ...c, messages: newMsgs, updatedAt: new Date().toISOString() };
      }
      return c;
    }));
  };

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem("docchat_conversations", JSON.stringify(conversations));
  }, [conversations]);

  useEffect(() => {
    if (activeConvId) {
      localStorage.setItem("docchat_active_conv_id", activeConvId);
    } else {
      localStorage.removeItem("docchat_active_conv_id");
    }
  }, [activeConvId]);

  const handleFile = async (file) => {
    if (!file) return;

    const allowedExtensions = [".pdf", ".docx", ".txt", ".md", ".csv", ".json"];
    const ext = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      alert("Unsupported file format. Supported formats: PDF, DOCX, TXT, MD, CSV, JSON");
      return;
    }

    setUploading(true);
    setUploadStatus("📂 Reading file...");

    const uploadStatuses = [
      "📂 Reading file bytes...",
      "⚙️ Extracting text...",
      "🔍 Parsing content structure...",
      "🚀 Creating session on server..."
    ];
    let uploadIdx = 0;
    const uploadInterval = setInterval(() => {
      uploadIdx = Math.min(uploadIdx + 1, uploadStatuses.length - 1);
      setUploadStatus(uploadStatuses[uploadIdx]);
    }, 700);

    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`${API_URL}/upload`, { method: "POST", body: formData });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Upload failed");
      }
      const data = await res.json();
      
      const newConv = {
        id: data.session_id,
        title: file.name,
        session: data,
        messages: [{
          role: "assistant",
          content: `✅ Loaded **${file.name}** (${data.pages} pages). Ask me anything about it!`
        }],
        suggestions: data.suggestions && data.suggestions.length > 0 ? data.suggestions : [
          "Summarize this document",
          "What are the key points?",
          "Find anything about pricing"
        ],
        updatedAt: new Date().toISOString()
      };

      setConversations(prev => [newConv, ...prev]);
      setActiveConvId(newConv.id);
      setSidebarOpen(false);
    } catch (e) {
      alert(e.message);
    } finally {
      clearInterval(uploadInterval);
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const sendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!input.trim() || !session || loading) return;

    const userMsg = { role: "user", content: input };
    const updatedMessages = [...messages, userMsg];
    
    // Update active conversation locally with user message
    updateActiveConvMessages(updatedMessages);
    const query = input;
    setInput("");
    setLoading(true);
    setLoadingStatus("🔍 Scanning document...");

    const statuses = [
      "🔍 Scanning document...",
      "🧠 Analyzing context...",
      "⚡ Generating answer from Gemini...",
      "✍️ Formatting response..."
    ];
    let statusIdx = 0;
    const interval = setInterval(() => {
      statusIdx = Math.min(statusIdx + 1, statuses.length - 1);
      setLoadingStatus(statuses[statusIdx]);
    }, 1200);

    try {
      const history = updatedMessages
        .slice(1) // skip the welcome message
        .slice(0, -1) // exclude the current message (sent separately)
        .map(m => ({ role: m.role, content: m.content }));

      const res = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: session.session_id,
          pdf_text: session.text,
          message: query,
          history,
        }),
      });
      if (!res.ok) throw new Error("Chat failed");
      const data = await res.json();
      updateActiveConvMessages([...updatedMessages, { role: "assistant", content: data.reply }]);
    } catch (err) {
      updateActiveConvMessages([...updatedMessages, { role: "assistant", content: "Sorry, I encountered an error communicating with the server. Please try again." }]);
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  const deleteConversation = (id, e) => {
    if (e) e.stopPropagation();
    const updated = conversations.filter(c => c.id !== id);
    setConversations(updated);
    if (activeConvId === id) {
      setActiveConvId(updated.length > 0 ? updated[0].id : "");
    }
  };

  const startNewChat = () => {
    setActiveConvId("");
    setSidebarOpen(false);
  };

  const selectSuggestion = (t) => {
    setInput(t);
  };

  return (
    <div className="app-root">
      {/* Mobile Top Bar Header */}
      <div className="mobile-only mobile-header">
        <button className="menu-toggle-btn" onClick={() => setSidebarOpen(true)}>
          ☰
        </button>
        <div style={styles.logo}>
          <span style={styles.logoMark}>⬡</span>
          <span style={styles.logoText} className="truncate-text">
            {session ? session.filename : "DocChat"}
          </span>
        </div>
        <button 
          className="mobile-new-chat-btn" 
          onClick={startNewChat} 
          title="New Chat"
        >
          ＋
        </button>
      </div>

      {/* Mobile Sidebar backdrop overlay */}
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar (left sidebar on desktop, drawer on mobile) */}
      <div className={`app-sidebar ${sidebarOpen ? "open" : ""}`} style={styles.sidebar}>
        <div className="mobile-only" style={{ display: "flex", justifyContent: "flex-end", width: "100%", marginBottom: "-10px" }}>
          <button className="close-drawer-btn" onClick={() => setSidebarOpen(false)}>
            ✕ Close
          </button>
        </div>

        <div style={styles.logo}>
          <span style={styles.logoMark}>⬡</span>
          <span style={styles.logoText}>DocChat</span>
        </div>
        <p className="tagline-text" style={styles.tagline}>
          Ask questions about PDF, Word, or text files using AI.
        </p>

        {/* Hidden file input */}
        <input 
          ref={fileInputRef} 
          type="file" 
          accept=".pdf,.docx,.txt,.md,.csv,.json" 
          style={{ display: "none" }}
          onChange={e => handleFile(e.target.files[0])} 
        />

        {/* New Chat Button (Desktop) */}
        {activeConvId && (
          <button className="new-chat-btn desktop-only" onClick={startNewChat}>
            ＋ New Chat
          </button>
        )}

        {/* File Card in Sidebar */}
        {session && (
          <div style={styles.fileCard}>
            <div style={styles.fileCardHeader}>
              <FileIcon />
              <span style={styles.fileName}>{session.filename}</span>
            </div>
            <div style={styles.fileMeta}>
              {session.pages} {session.pages === 1 ? "page" : "pages"} · {(session.characters / 1000).toFixed(1)}k chars
            </div>
            <button style={styles.resetBtn} onClick={() => deleteConversation(activeConvId)}>
              Close Document
            </button>
          </div>
        )}

        {/* Conversations History List */}
        {conversations.length > 0 && (
          <div className="conv-section">
            <p className="conv-section-title">Recent Chats</p>
            <div className="conv-list custom-scrollbar">
              {conversations.map(c => (
                <div
                  key={c.id}
                  className={`conv-item ${c.id === activeConvId ? "active" : ""}`}
                  onClick={() => {
                    setActiveConvId(c.id);
                    setSidebarOpen(false);
                  }}
                >
                  <FileIcon />
                  <span className="conv-title">{c.title}</span>
                  <button
                    className="conv-delete-btn"
                    onClick={(e) => deleteConversation(c.id, e)}
                    title="Delete Chat"
                  >
                    <TrashIcon />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sidebar Tips */}
        {session && (
          <div className="desktop-only sidebar-tips" style={styles.tips}>
            <p style={styles.tipsTitle}>Try asking:</p>
            {suggestions.map(t => (
              <button key={t} style={styles.tipBtn} onClick={() => selectSuggestion(t)}>
                "{t}"
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main content area */}
      <div className="app-main" style={styles.main}>
        {/* If no active conversation, show the main upload screen */}
        {!activeConvId ? (
          <div style={styles.empty}>
            <span style={styles.emptyIcon}>
              {uploading ? (
                <div className="spinner-large" />
              ) : (
                "📁"
              )}
            </span>
            <p style={styles.emptyTitle}>
              {uploading ? uploadStatus : "Upload a document to start"}
            </p>
            <p style={styles.emptySub}>
              {uploading 
                ? "Please wait while we process the document..." 
                : "Select a PDF, Word doc (.docx), TXT, Markdown, CSV, or JSON file to start chatting."
              }
            </p>
            
            {!uploading && (
              <div 
                className="main-upload-area"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                style={{
                  ...styles.dropzone,
                  width: "100%",
                  maxWidth: "480px",
                  marginTop: "24px",
                  padding: "48px 24px",
                  ...(dragOver ? styles.dropzoneActive : {})
                }}
              >
                <div style={styles.uploadIcon}><UploadIcon /></div>
                <p style={styles.dropText}>Drag & drop a file here</p>
                <p style={styles.dropSub}>or click to browse local files</p>
              </div>
            )}
          </div>
        ) : (
          /* If there is an active conversation, show the chat feed */
          <div className="chat-area custom-scrollbar" style={styles.chatArea}>
            {messages.map((m, i) => (
              <div key={i} style={{ ...styles.bubble, ...(m.role === "user" ? styles.userBubble : styles.aiBubble) }}>
                {m.role === "assistant" && <div style={styles.aiLabel}>AI</div>}
                <p style={styles.bubbleText}>{m.content}</p>
              </div>
            ))}

            {/* Quick Suggestions for first message */}
            {messages.length === 1 && (
              <div className="welcome-suggestions">
                {suggestions.map(t => (
                  <button key={t} className="suggestion-card" onClick={() => selectSuggestion(t)}>
                    <span style={{ marginRight: "6px" }}>💡</span> {t}
                  </button>
                ))}
              </div>
            )}

            {/* Loading / Thinking indicator */}
            {loading && (
              <div style={{ ...styles.bubble, ...styles.aiBubble }}>
                <div style={styles.aiLabel}>AI</div>
                <div style={styles.loadingContainer}>
                  <div style={styles.spinnerSmall} />
                  <span style={styles.loadingText}>{loadingStatus}</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}

        {/* Message Input Box (Bottom) */}
        <form className="input-row" style={styles.inputRow} onSubmit={sendMessage}>
          <input
            style={styles.input}
            placeholder={session ? "Ask something about your document..." : "Upload a document to start"}
            value={input}
            disabled={!session || loading}
            onChange={e => setInput(e.target.value)}
          />
          <button
            type="submit"
            style={{ ...styles.sendBtn, ...(!session || loading || !input.trim() ? styles.sendBtnDisabled : {}) }}
            disabled={!session || loading || !input.trim()}
          >
            <SendIcon />
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  root: {
    display: "flex",
    height: "100vh",
    background: "#0f0f13",
    color: "#e8e8f0",
    fontFamily: "'Inter', system-ui, sans-serif",
    overflow: "hidden",
  },
  sidebar: {
    width: "280px",
    minWidth: "280px",
    background: "#16161e",
    borderRight: "1px solid #2a2a38",
    padding: "28px 20px",
    display: "flex",
    flexDirection: "column",
    gap: "24px",
  },
  logo: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  logoMark: {
    fontSize: "22px",
    color: "#7c6fcd",
  },
  logoText: {
    fontSize: "18px",
    fontWeight: "700",
    letterSpacing: "-0.3px",
    color: "#e8e8f0",
  },
  tagline: {
    fontSize: "13px",
    color: "#888",
    margin: 0,
    lineHeight: "1.5",
  },
  dropzone: {
    border: "1.5px dashed #333",
    borderRadius: "12px",
    padding: "32px 16px",
    textAlign: "center",
    cursor: "pointer",
    transition: "all 0.2s",
    background: "#1c1c26",
  },
  dropzoneActive: {
    borderColor: "#7c6fcd",
    background: "#1e1b2e",
  },
  uploadIcon: {
    color: "#555",
    marginBottom: "10px",
  },
  dropText: {
    margin: "0 0 4px",
    fontSize: "14px",
    fontWeight: "500",
    color: "#ccc",
  },
  dropSub: {
    margin: 0,
    fontSize: "12px",
    color: "#555",
  },
  fileCard: {
    background: "#1c1c26",
    border: "1px solid #2a2a38",
    borderRadius: "12px",
    padding: "16px",
    width: "100%",
  },
  fileCardHeader: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    color: "#7c6fcd",
    marginBottom: "6px",
  },
  fileName: {
    fontSize: "13px",
    fontWeight: "500",
    color: "#e0e0f0",
    wordBreak: "break-all",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  fileMeta: {
    fontSize: "11px",
    color: "#888",
    marginBottom: "12px",
  },
  resetBtn: {
    background: "none",
    border: "1px solid #333",
    color: "#888",
    fontSize: "12px",
    borderRadius: "6px",
    padding: "6px 12px",
    cursor: "pointer",
    width: "100%",
    transition: "all 0.2s",
  },
  tips: {
    marginTop: "auto",
  },
  tipsTitle: {
    fontSize: "11px",
    color: "#444",
    textTransform: "uppercase",
    letterSpacing: "0.8px",
    marginBottom: "10px",
  },
  tipBtn: {
    display: "block",
    width: "100%",
    textAlign: "left",
    background: "none",
    border: "none",
    color: "#666",
    fontSize: "12px",
    padding: "6px 0",
    cursor: "pointer",
    lineHeight: "1.4",
  },
  main: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
  chatArea: {
    flex: 1,
    overflowY: "auto",
    padding: "32px 40px",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  empty: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    margin: "auto",
    padding: "40px",
  },
  emptyIcon: {
    fontSize: "48px",
    marginBottom: "16px",
    opacity: 0.4,
  },
  emptyTitle: {
    fontSize: "18px",
    fontWeight: "600",
    color: "#555",
    margin: "0 0 8px",
  },
  emptySub: {
    fontSize: "13px",
    color: "#3a3a4a",
    margin: 0,
  },
  bubble: {
    maxWidth: "680px",
    padding: "14px 18px",
    borderRadius: "14px",
    lineHeight: "1.6",
  },
  aiBubble: {
    background: "#1c1c26",
    border: "1px solid #2a2a38",
    alignSelf: "flex-start",
  },
  userBubble: {
    background: "#2a1f5e",
    border: "1px solid #3d2f8a",
    alignSelf: "flex-end",
  },
  aiLabel: {
    fontSize: "10px",
    fontWeight: "700",
    color: "#7c6fcd",
    letterSpacing: "1px",
    marginBottom: "6px",
  },
  bubbleText: {
    margin: 0,
    fontSize: "14px",
    color: "#d8d8e8",
    whiteSpace: "pre-wrap",
  },
  inputRow: {
    padding: "20px 40px",
    borderTop: "1px solid #1e1e28",
    display: "flex",
    gap: "12px",
    background: "#0f0f13",
  },
  input: {
    flex: 1,
    background: "#16161e",
    border: "1px solid #2a2a38",
    borderRadius: "10px",
    color: "#e8e8f0",
    fontSize: "14px",
    padding: "12px 16px",
    outline: "none",
  },
  sendBtn: {
    background: "#7c6fcd",
    border: "none",
    borderRadius: "10px",
    color: "#fff",
    padding: "12px 16px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: {
    background: "#2a2a38",
    color: "#444",
    cursor: "not-allowed",
  },
  loadingContainer: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginTop: "4px",
  },
  spinnerSmall: {
    width: "14px",
    height: "14px",
    border: "2px solid #333",
    borderTopColor: "#7c6fcd",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
  loadingText: {
    fontSize: "13px",
    color: "#888",
    fontStyle: "italic",
  },
};
