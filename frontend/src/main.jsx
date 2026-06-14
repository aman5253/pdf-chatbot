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
  .truncate-text {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 150px;
  }

  /* Structural Layout Classes */
  .app-root {
    display: flex;
    height: 100vh;
    height: 100dvh;
    background: #0f0f13;
    color: #e8e8f0;
    overflow: hidden;
  }
  
  .app-sidebar {
    width: 280px;
    min-width: 280px;
    background: #16161e;
    border-right: 1px solid #2a2a38;
    padding: 28px 20px;
    display: flex;
    flex-direction: column;
    gap: 24px;
    box-sizing: border-box;
  }
  
  .app-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: #0f0f13;
    height: 100%;
  }

  .chat-area {
    flex: 1;
    overflow-y: auto;
    padding: 32px 40px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  
  .input-row {
    padding: 20px 40px;
    border-top: 1px solid #1e1e28;
    display: flex;
    gap: 12px;
    background: #0f0f13;
    align-items: center;
  }

  .tagline-text {
    font-size: 13px;
    color: #888;
    margin: 0;
    line-height: 1.5;
  }
  
  .sidebar-tips {
    margin-top: auto;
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

  /* Custom Scrollbar for Chat Area and History */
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

  /* Sidebar History & Navigation Elements */
  .new-chat-btn {
    background: #7c6fcd;
    color: #fff;
    border: none;
    border-radius: 8px;
    padding: 11px 14px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    transition: background 0.2s;
  }
  .new-chat-btn:hover {
    background: #6253b3;
  }
  
  .conv-section {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1;
    overflow: hidden;
    margin-top: 8px;
  }
  
  .conv-section-title {
    font-size: 11px;
    color: #555;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    margin-bottom: 4px;
    font-weight: 600;
  }
  
  .conv-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    overflow-y: auto;
    flex: 1;
  }
  
  .conv-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 8px;
    background: #1c1c26;
    border: 1px solid #2a2a38;
    cursor: pointer;
    transition: all 0.2s;
    position: relative;
    overflow: hidden;
  }
  .conv-item:hover {
    border-color: #555;
    background: #222230;
  }
  .conv-item.active {
    background: #222230;
    border-color: #7c6fcd;
  }
  
  .conv-title {
    font-size: 13px;
    font-weight: 500;
    color: #ccc;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    flex: 1;
    text-align: left;
  }
  
  .conv-delete-btn {
    background: none;
    border: none;
    color: #666;
    font-size: 14px;
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
    transition: all 0.2s;
  }
  .conv-delete-btn:hover {
    color: #e06c75;
    background: rgba(224, 108, 117, 0.1);
  }

  .close-drawer-btn {
    background: #1c1c26;
    border: 1px solid #2a2a38;
    color: #888;
    border-radius: 6px;
    padding: 8px 14px;
    font-size: 12px;
    cursor: pointer;
    font-weight: 600;
    transition: all 0.2s;
  }
  .close-drawer-btn:hover {
    background: #222230;
    color: #fff;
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
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      height: 100vh !important;
      height: 100dvh !important;
      width: 280px !important;
      min-width: 280px !important;
      max-width: 280px !important;
      flex-direction: column !important;
      justify-content: flex-start !important;
      align-items: stretch !important;
      transform: translateX(-100%) !important;
      transition: transform 0.3s ease-in-out !important;
      z-index: 1001 !important;
      box-shadow: 4px 0 24px rgba(0,0,0,0.5) !important;
      padding: 20px !important;
      gap: 20px !important;
      border-right: 1px solid #2a2a38 !important;
      border-bottom: none !important;
      background: #16161e !important;
    }
    
    .app-sidebar.open {
      transform: translateX(0) !important;
    }
    
    .sidebar-backdrop {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      height: 100dvh;
      background: rgba(0,0,0,0.6);
      z-index: 1000;
      backdrop-filter: blur(4px);
    }

    .mobile-header {
      height: 60px;
      min-height: 60px;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 16px;
      background: #16161e;
      border-bottom: 1px solid #2a2a38;
      z-index: 999;
    }
    
    .menu-toggle-btn {
      background: none;
      border: none;
      color: #7c6fcd;
      font-size: 24px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      border-radius: 8px;
      transition: background 0.2s;
    }
    .menu-toggle-btn:active {
      background: #222230;
    }
    
    .mobile-new-chat-btn {
      background: #1c1c26;
      color: #7c6fcd;
      border: 1px solid #2a2a38;
      border-radius: 8px;
      width: 36px;
      height: 36px;
      font-size: 20px;
      font-weight: 500;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
    }
    .mobile-new-chat-btn:active {
      background: #222230;
      border-color: #7c6fcd;
    }
    
    .app-main {
      height: calc(100vh - 60px) !important;
      height: calc(100dvh - 60px) !important;
    }
    
    .mobile-compact-card {
      display: flex !important;
      align-items: center;
      gap: 8px;
      background: #1c1c26;
      padding: 10px 14px;
      border-radius: 8px;
      border: 1px solid #2a2a38;
      width: 100%;
    }
    
    .mobile-compact-filename {
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 150px;
      color: #e8e8f0;
    }
    
    .mobile-reset-btn {
      background: none;
      border: none;
      color: #e06c75;
      font-size: 16px;
      cursor: pointer;
      padding: 6px 10px !important;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-left: auto;
    }
    
    .mobile-upload-btn {
      background: #7c6fcd;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 12px 18px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      width: 100%;
      transition: background 0.2s;
      text-align: center;
    }
    
    .mobile-upload-btn:active {
      background: #6253b3;
    }
    
    .chat-area {
      padding: 16px !important;
      gap: 12px !important;
    }
    
    .input-row {
      padding: 12px 16px !important;
    }
    
    .input-row input {
      font-size: 16px !important; /* Prevents auto-zoom on iOS Safari */
    }
 
    .welcome-suggestions {
      grid-template-columns: 1fr !important;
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
