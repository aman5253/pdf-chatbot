import { useState, useRef, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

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

function FileIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

export default function App() {
  const [session, setSession] = useState(() => {
    try {
      const saved = localStorage.getItem("docchat_session");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem("docchat_messages");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [suggestions, setSuggestions] = useState(() => {
    try {
      const saved = localStorage.getItem("docchat_suggestions");
      return saved ? JSON.parse(saved) : [
        "Summarize this document",
        "What are the key points?",
        "Find anything about pricing"
      ];
    } catch {
      return [
        "Summarize this document",
        "What are the key points?",
        "Find anything about pricing"
      ];
    }
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (session) {
      localStorage.setItem("docchat_session", JSON.stringify(session));
    } else {
      localStorage.removeItem("docchat_session");
    }
  }, [session]);

  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem("docchat_messages", JSON.stringify(messages));
    } else {
      localStorage.removeItem("docchat_messages");
    }
  }, [messages]);

  useEffect(() => {
    if (suggestions && suggestions.length > 0) {
      localStorage.setItem("docchat_suggestions", JSON.stringify(suggestions));
    } else {
      localStorage.removeItem("docchat_suggestions");
    }
  }, [suggestions]);

  const handleFile = async (file) => {
    if (!file || !file.name.endsWith(".pdf")) {
      alert("Please upload a PDF file.");
      return;
    }
    setUploading(true);
    setUploadStatus("📂 Reading PDF bytes...");

    const uploadStatuses = [
      "📂 Reading PDF bytes...",
      "⚙️ Extracting text and parsing pages...",
      "🔍 Validating document integrity...",
      "🚀 Creating secure session on server..."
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
      setSession(data);
      if (data.suggestions && data.suggestions.length > 0) {
        setSuggestions(data.suggestions);
      }
      setMessages([{
        role: "assistant",
        content: `✅ Loaded **${data.filename}** (${data.pages} pages). Ask me anything about it!`
      }]);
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

  const sendMessage = async () => {
    if (!input.trim() || !session || loading) return;
    const userMsg = { role: "user", content: input };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    setLoadingStatus("🔍 Scanning PDF content...");

    const statuses = [
      "🔍 Scanning PDF content...",
      "🧠 Analyzing relevant sections...",
      "⚡ Formulating response with Gemini...",
      "✍️ Polishing response..."
    ];
    let statusIdx = 0;
    const interval = setInterval(() => {
      statusIdx = Math.min(statusIdx + 1, statuses.length - 1);
      setLoadingStatus(statuses[statusIdx]);
    }, 1200);

    try {
      const history = newMessages
        .slice(1) // skip the welcome message
        .slice(0, -1) // exclude the current message (sent separately)
        .map(m => ({ role: m.role, content: m.content }));

      const res = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: session.session_id,
          pdf_text: session.text,
          message: input,
          history,
        }),
      });
      if (!res.ok) throw new Error("Chat failed");
      const data = await res.json();
      setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: "Sorry, something went wrong. Please try again." }]);
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  const reset = () => {
    localStorage.removeItem("docchat_session");
    localStorage.removeItem("docchat_messages");
    localStorage.removeItem("docchat_suggestions");
    setSession(null);
    setMessages([]);
    setInput("");
    setSuggestions([
      "Summarize this document",
      "What are the key points?",
      "Find anything about pricing"
    ]);
  };

  return (
    <div className="app-root" style={styles.root}>
      <div className="app-sidebar" style={styles.sidebar}>
        <div style={styles.logo}>
          <span style={styles.logoMark}>⬡</span>
          <span style={styles.logoText}>DocChat</span>
        </div>
        <p className="tagline-text" style={styles.tagline}>Ask questions about any PDF document using AI.</p>

        {session ? (
          <>
            {/* Desktop File Card */}
            <div className="desktop-only" style={styles.fileCard}>
              <div style={styles.fileCardHeader}>
                <FileIcon />
                <span style={styles.fileName}>{session.filename}</span>
              </div>
              <div style={styles.fileMeta}>{session.pages} pages · {(session.characters / 1000).toFixed(1)}k chars</div>
              <button style={styles.resetBtn} onClick={reset}>Upload another PDF</button>
            </div>
            
            {/* Mobile Compact File Card */}
            <div className="mobile-only mobile-compact-card">
              <FileIcon />
              <span className="mobile-compact-filename">{session.filename}</span>
              <button className="mobile-reset-btn" onClick={reset} title="Upload another PDF">✕</button>
            </div>
          </>
        ) : (
          <>
            {/* Desktop Dropzone */}
            <div
              className="desktop-only"
              style={{ ...styles.dropzone, ...(dragOver ? styles.dropzoneActive : {}) }}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <input ref={fileInputRef} type="file" accept=".pdf" style={{ display: "none" }}
                onChange={e => handleFile(e.target.files[0])} />
              {uploading ? (
                <div style={styles.uploading}>
                  <div style={styles.spinner} />
                  <span>{uploadStatus}</span>
                </div>
              ) : (
                <>
                  <div style={styles.uploadIcon}><UploadIcon /></div>
                  <p style={styles.dropText}>Drop a PDF here</p>
                  <p style={styles.dropSub}>or click to browse</p>
                </>
              )}
            </div>

            {/* Mobile Upload Button */}
            <div className="mobile-only">
              <input ref={fileInputRef} type="file" accept=".pdf" style={{ display: "none" }}
                onChange={e => handleFile(e.target.files[0])} />
              <button className="mobile-upload-btn" onClick={() => fileInputRef.current?.click()}>
                {uploading ? "Uploading..." : "+ Upload PDF"}
              </button>
            </div>
          </>
        )}

        <div className="desktop-only sidebar-tips" style={styles.tips}>
          <p style={styles.tipsTitle}>Try asking:</p>
          {suggestions.map(t => (
            <button key={t} style={styles.tipBtn}
              onClick={() => session && setInput(t)}>"{t}"</button>
          ))}
        </div>
      </div>

      <div className="app-main" style={styles.main}>
        <div className="chat-area custom-scrollbar" style={styles.chatArea}>
          {messages.length === 0 && (
            <div style={styles.empty}>
              <span style={styles.emptyIcon}>📄</span>
              <p style={styles.emptyTitle}>Upload a PDF to get started</p>
              <p style={styles.emptySub}>Your document stays in your session — nothing is stored permanently.</p>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} style={{ ...styles.bubble, ...(m.role === "user" ? styles.userBubble : styles.aiBubble) }}>
              {m.role === "assistant" && <div style={styles.aiLabel}>AI</div>}
              <p style={styles.bubbleText}>{m.content}</p>
            </div>
          ))}
          
          {/* Welcome suggestions shown inside the chat log, perfect for mobile and desktop */}
          {messages.length === 1 && (
            <div className="welcome-suggestions">
              {suggestions.map(t => (
                <button key={t} className="suggestion-card"
                  onClick={() => setInput(t)}>
                  <span style={{ marginRight: "6px" }}>💡</span> {t}
                </button>
              ))}
            </div>
          )}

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

        <div className="input-row" style={styles.inputRow}>
          <input
            style={styles.input}
            placeholder={session ? "Ask something about your PDF..." : "Upload a PDF first"}
            value={input}
            disabled={!session || loading}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && sendMessage()}
          />
          <button
            style={{ ...styles.sendBtn, ...(!session || loading || !input.trim() ? styles.sendBtnDisabled : {}) }}
            onClick={sendMessage}
            disabled={!session || loading || !input.trim()}
          >
            <SendIcon />
          </button>
        </div>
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
  uploading: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "12px",
    color: "#888",
    fontSize: "13px",
  },
  spinner: {
    width: "24px",
    height: "24px",
    border: "2px solid #333",
    borderTopColor: "#7c6fcd",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
  fileCard: {
    background: "#1c1c26",
    border: "1px solid #2a2a38",
    borderRadius: "12px",
    padding: "16px",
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
  },
  fileMeta: {
    fontSize: "11px",
    color: "#555",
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
  dots: {
    display: "flex",
    gap: "4px",
    padding: "4px 0",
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
