import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

const style = document.createElement("style");
style.textContent = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0f0f13; font-family: 'Inter', system-ui, sans-serif; overflow: hidden; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes blink { 0%, 80%, 100% { opacity: 0.2; } 40% { opacity: 1; } }
  
  /* Desktop/Mobile Utility Classes */
  .desktop-only {
    display: block;
  }
  .mobile-only {
    display: none !important;
  }

  /* Chat Suggestions Grid */
  .welcome-suggestions {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 12px;
    width: 100%;
    max-width: 680px;
    margin: 12px 0 24px 0;
    align-self: flex-start;
  }
  
  .suggestion-card {
    background: #1c1c26;
    border: 1px solid #2a2a38;
    border-radius: 10px;
    padding: 12px 14px;
    color: #ccc;
    font-size: 13px;
    text-align: left;
    cursor: pointer;
    transition: all 0.2s ease;
    line-height: 1.4;
    font-family: inherit;
  }
  
  .suggestion-card:hover {
    background: #222230;
    border-color: #7c6fcd;
    color: #fff;
    transform: translateY(-1px);
  }

  /* Custom Scrollbar for Chat Area */
  .custom-scrollbar::-webkit-scrollbar {
    width: 6px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: #2a2a38;
    border-radius: 3px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: #3a3a4c;
  }

  /* Mobile Responsive Overrides */
  @media (max-width: 768px) {
    .desktop-only {
      display: none !important;
    }
    .mobile-only {
      display: flex !important;
    }
    .mobile-only.block {
      display: block !important;
    }
    
    .app-root {
      flex-direction: column !important;
    }
    
    .app-sidebar {
      width: 100% !important;
      min-width: 100% !important;
      height: 60px !important;
      min-height: 60px !important;
      border-right: none !important;
      border-bottom: 1px solid #2a2a38 !important;
      padding: 0 16px !important;
      flex-direction: row !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 12px !important;
    }
    
    .app-main {
      height: calc(100vh - 60px) !important;
    }
    
    .mobile-compact-card {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #1c1c26;
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid #2a2a38;
      max-width: 200px;
    }
    
    .mobile-compact-filename {
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 110px;
      color: #e8e8f0;
    }
    
    .mobile-reset-btn {
      background: none;
      border: none;
      color: #e06c75;
      font-size: 16px;
      cursor: pointer;
      padding: 0 2px;
      display: flex;
      align-items: center;
    }
    
    .mobile-upload-btn {
      background: #7c6fcd;
      color: #fff;
      border: none;
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s;
    }
    
    .mobile-upload-btn:active {
      background: #6253b3;
    }
    
    .chat-area {
      padding: 16px !important;
    }
    
    .input-row {
      padding: 12px 16px !important;
    }

    .welcome-suggestions {
      grid-template-columns: 1fr;
      margin-top: 10px;
      width: 100%;
    }
    
    .bubble {
      max-width: 90% !important;
    }
  }
`;
document.head.appendChild(style);

createRoot(document.getElementById("root")).render(
  <StrictMode><App /></StrictMode>
);
