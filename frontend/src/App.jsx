
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useRef, useState } from "react";

import {
  Bot,
  Code2,
  FolderCode,
  Upload,
  FileCode2,
  MessageSquare,
  Plus,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  X,
  ArrowUp,
  ShieldCheck,
  Menu,
  User,
  ChevronRight,
  FileText,
  Pencil,
Download
} from "lucide-react";

import "./App.css";

const API_URL = "https://repochat-backend-5ei4.onrender.com/api";


function groupChatHistory(chats) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const weekAgo = new Date(today);
  weekAgo.setDate(today.getDate() - 7);

  const groups = {
    Today: [],
    Yesterday: [],
    "Previous 7 Days": [],
    Earlier: []
  };

  chats.forEach((chat) => {
    const date = new Date(chat.updatedAt);

    if (Number.isNaN(date.getTime())) {
      groups.Earlier.push(chat);
      return;
    }

    date.setHours(0, 0, 0, 0);

    if (date.getTime() === today.getTime()) {
      groups.Today.push(chat);
    } else if (date.getTime() === yesterday.getTime()) {
      groups.Yesterday.push(chat);
    } else if (date.getTime() >= weekAgo.getTime()) {
      groups["Previous 7 Days"].push(chat);
    } else {
      groups.Earlier.push(chat);
    }
  });

  return Object.entries(groups).filter(
    ([, conversations]) => conversations.length > 0
  );
}

function convertSourceCitations(content) {
  return content.replace(
    /\[Source:\s*([^,\]]+),\s*Lines?\s*([\d\s,–-]+(?:and\s+\d+)?)\]/gi,
    (match, filePath, lineText) => {
      const numbers = (lineText.match(/\d+/g) || []).map(Number);

      if (!numbers.length) return match;

      const start = Math.min(...numbers);
      const end = Math.max(...numbers);

      const href = `#repochat-source/${encodeURIComponent(
        filePath.trim()
      )}/${start}/${end}`;

      return `[${match}](${href})`;
    }
  );
}

function App() {
  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [repository, setRepository] = useState(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  // Navigation
  const [activeView, setActiveView] = useState("repositories");

  // Code Explorer
  const [codeFiles, setCodeFiles] = useState([]);
  const [selectedCodeFile, setSelectedCodeFile] = useState(null);
  const [fileContent, setFileContent] = useState("");
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const [codeError, setCodeError] = useState("");
const [citationRange, setCitationRange] = useState(null);

 // AI Chat
const [question, setQuestion] = useState("");
const [messages, setMessages] = useState([]);
const [asking, setAsking] = useState(false);
const [chatError, setChatError] = useState("");

// Chat History
const [chatHistory, setChatHistory] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem("repochat_history")) || [];
  } catch {
    return [];
  }
});
const [historySearch, setHistorySearch] = useState("");
const [currentChatId, setCurrentChatId] = useState(null);


// ==========================================
// CHAT HISTORY
// ==========================================

const saveChatSession = (updatedMessages) => {
  if (!repository || updatedMessages.length === 0) return;

  const chatId =
    currentChatId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const firstQuestion = updatedMessages.find(
    (message) => message.role === "user"
  );

  const session = {
    id: chatId,
    title: firstQuestion
      ? firstQuestion.content.slice(0, 45)
      : "New conversation",
    repository,
    messages: updatedMessages,
    updatedAt: new Date().toISOString()
  };

  const updatedHistory = [
    session,
    ...chatHistory.filter((chat) => chat.id !== chatId)
  ];

  setCurrentChatId(chatId);
  setChatHistory(updatedHistory);

  try {
    localStorage.setItem(
      "repochat_history",
      JSON.stringify(updatedHistory)
    );
  } catch (error) {
    setChatError("Unable to save chat history in this browser.");
  }
};

const openChatSession = (session) => {
  setRepository(session.repository);
  setMessages(session.messages);
  setCurrentChatId(session.id);
  setQuestion("");
  setChatError("");
  setCitationRange(null);
  setActiveView("assistant");
};

const startNewChat = () => {
  setMessages([]);
  setQuestion("");
  setChatError("");
  setCurrentChatId(null);
  setCitationRange(null);
  setActiveView("assistant");
};

// CLEAR CURRENT CHAT
const clearCurrentChat = () => {
  if (messages.length === 0) {
    alert("There are no messages to clear.");
    return;
  }

  const confirmed = window.confirm(
    "Are you sure you want to clear this conversation?"
  );

  if (!confirmed) return;

  const updatedHistory = chatHistory.filter(
    (chat) => chat.id !== currentChatId
  );

  setChatHistory(updatedHistory);

  localStorage.setItem(
    "repochat_history",
    JSON.stringify(updatedHistory)
  );

  setMessages([]);
  setQuestion("");
  setChatError("");
  setCitationRange(null);
  setCurrentChatId(null);
};

const deleteChatSession = (chatId) => {
  const updatedHistory = chatHistory.filter(
    (chat) => chat.id !== chatId
  );

  setChatHistory(updatedHistory);

  localStorage.setItem(
    "repochat_history",
    JSON.stringify(updatedHistory)
  );

  if (currentChatId === chatId) {
    startNewChat();
  }
};
// RENAME CHAT SESSION
const renameChatSession = (chatId, newTitle) => {
  const updatedHistory = chatHistory.map((chat) =>
    chat.id === chatId
      ? { ...chat, title: newTitle }
      : chat
  );

  setChatHistory(updatedHistory);

  localStorage.setItem(
    "repochat_history",
    JSON.stringify(updatedHistory)
  );
};

// EXPORT CHAT
const exportChat = (format) => {
  if (!messages.length) {
    alert("There are no messages to export.");
    return;
  }

  const content = messages
    .map((message) => {
      const role =
        message.role === "user" ? "You" : "RepoChat AI";

      return `## ${role}\n\n${message.content}`;
    })
    .join("\n\n---\n\n");

  const fileContent =
    format === "md"
      ? `# RepoChat Conversation\n\n${content}`
      : content.replace(/^## /gm, "").replace(/^---$/gm, "");

  const blob = new Blob([fileContent], {
    type: format === "md" ? "text/markdown" : "text/plain",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `repochat-conversation.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
};


  // ==========================================
  // FILE VALIDATION
  // ==========================================

  const validateFile = (file) => {
    setError("");

    if (!file.name.toLowerCase().endsWith(".zip")) {
      setError("Please select a ZIP file.");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setError("File size must be below 50 MB.");
      return;
    }

    setSelectedFile(file);
    setRepository(null);
    setMessages([]);
    setCurrentChatId(null);
    setChatError("");
    setCodeFiles([]);
    setSelectedCodeFile(null);
    setFileContent("");
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (file) {
      validateFile(file);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);

    const file = event.dataTransfer.files?.[0];

    if (file) {
      validateFile(file);
    }
  };

  // ==========================================
  // REPOSITORY UPLOAD
  // ==========================================

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select a repository ZIP file first.");
      return;
    }

    setUploading(true);
    setError("");
    setRepository(null);

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const response = await fetch(
        `${API_URL}/repositories/upload`,
        {
          method: "POST",
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Upload failed.");
      }

      setRepository(data);
      setSelectedFile(null);
      setActiveView("repositories");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

    } catch (err) {
      setError(
        err.message || "Unable to connect to RepoChat backend."
      );
    } finally {
      setUploading(false);
    }
  };

  // ==========================================
  // CODE EXPLORER - LOAD FILE LIST
  // ==========================================

  const loadCodeFiles = async () => {
    if (!repository) {
      return;
    }

    setLoadingFiles(true);
    setCodeError("");

    try {
      const response = await fetch(
        `${API_URL}/repositories/${repository.repository_id}/files`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load files.");
      }

      setCodeFiles(data.files || []);

    } catch (err) {
      setCodeError(
        err.message || "Unable to load repository files."
      );
    } finally {
      setLoadingFiles(false);
    }
  };

  // ==========================================
  // CODE EXPLORER - OPEN FILE
  // ==========================================

  const openCodeFile = async (filePath) => {
    if (!repository || loadingFile) {
      return;
    }

    setSelectedCodeFile(filePath);
    setFileContent("");
    setCodeError("");
    setLoadingFile(true);

    try {
      const response = await fetch(
        `${API_URL}/repositories/${repository.repository_id}/file?path=${encodeURIComponent(filePath)}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to open file.");
      }

      setFileContent(data.content || "");

    } catch (err) {
      setCodeError(
        err.message || "Unable to read this source file."
      );
    } finally {
      setLoadingFile(false);
    }
  };

  // ==========================================
  // SIDEBAR NAVIGATION
  // ==========================================

  const handleNavigation = async (view) => {
    setActiveView(view);

    if (view === "code" && repository) {
      await loadCodeFiles();
    }
  };


// ==========================================
// GEMINI AI CHAT
// ==========================================

const handleAsk = async (event) => {
  event.preventDefault();

  const userQuestion = question.trim();

  if (!userQuestion || !repository || asking) {
    return;
  }

  setQuestion("");
  setChatError("");
  setAsking(true);

  // Show the user's question immediately
  const userMessage = {
    role: "user",
    content: userQuestion
  };

  setMessages((previous) => [...previous, userMessage]);

  try {
    const response = await fetch(
      `${API_URL}/repositories/ask`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          repository_id: repository.repository_id,
          question: userQuestion
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "AI request failed.");
    }

    const assistantMessage = {
      role: "assistant",
      content: data.answer || "No answer was generated."
    };

    // Save both messages in the conversation
    setMessages((previous) => {
      const updatedMessages = [
        ...previous,
        assistantMessage
      ];

      saveChatSession(updatedMessages);

      return updatedMessages;
    });

  } catch (err) {
    setChatError(
      err.message || "Unable to get an AI response."
    );
  } finally {
    setAsking(false);

    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({
        behavior: "smooth"
      });
    }, 100);
  }
};



  // ==========================================
  // RESET REPOSITORY
  // ==========================================

  const resetRepository = () => {
    setRepository(null);
    setSelectedFile(null);
    setError("");
    setQuestion("");
    setMessages([]);
    setCurrentChatId(null);
    setChatError("");
    setCodeFiles([]);
    setSelectedCodeFile(null);
    setFileContent("");
    setCodeError("");
    setActiveView("repositories");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="app-container">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">
            <Bot size={25} />
          </div>

          <div>
            <h2>RepoChat</h2>
            <span>AI CODE ASSISTANT</span>
          </div>
        </div>

        <button
          className="new-chat-button"
          onClick={resetRepository}
        >
          <Plus size={18} />
          New Repository
        </button>

        <div className="sidebar-section">
          <p className="sidebar-heading">WORKSPACE</p>

          <button
            className={`sidebar-link ${activeView === "repositories" ? "active" : ""}`}
            onClick={() => handleNavigation("repositories")}
          >
            <FolderCode size={18} />
            <span>Repositories</span>
          </button>

          <button
            className={`sidebar-link ${activeView === "assistant" ? "active" : ""}`}
            onClick={() => handleNavigation("assistant")}
          >
            <MessageSquare size={18} />
            <span>AI Assistant</span>
          </button>

          <button
            className={`sidebar-link ${activeView === "code" ? "active" : ""}`}
            onClick={() => handleNavigation("code")}
          >
            <Code2 size={18} />
            <span>Code Explorer</span>
          </button>
        </div>


<div className="sidebar-section chat-history-section">
  <p className="sidebar-heading">CHAT HISTORY</p>

<input
  type="text"
  className="history-search-input"
  placeholder="Search conversations..."
  value={historySearch}
  onChange={(e) => setHistorySearch(e.target.value)}
/>


  {chatHistory.filter((chat) =>
  chat.title.toLowerCase().includes(historySearch.trim().toLowerCase())
).length === 0 ? (
<p className="history-empty">
  {historySearch.trim()
    ? "No matching conversations found."
    : "No saved conversations yet."}
</p>
   
  ) : (
    <div className="chat-history-groups">
      {
groupChatHistory(
  chatHistory.filter((chat) =>
    chat.title.toLowerCase().includes(historySearch.trim().toLowerCase())
  )
).map(([groupName, chats]) => (
        <div className="history-group" key={groupName}>
          <p className="history-group-heading">{groupName}</p>

          <div className="chat-history-list">
            {chats.map((chat) => (
            <div
  className={`history-item ${
    currentChatId === chat.id ? "active" : ""
  }`}
  key={chat.id}
>
  <button
    className="history-open-button"
    onClick={() => openChatSession(chat)}
    title={chat.title}
  >
    <MessageSquare size={15} />
    <span>{chat.title}</span>
  </button>

  <button
    className="history-rename-button"
    onClick={() => {
      const newTitle = window.prompt(
        "Enter new conversation name:",
        chat.title
      );

      if (newTitle && newTitle.trim()) {
        renameChatSession(chat.id, newTitle.trim());
      }
    }}
    title="Rename conversation"
    aria-label="Rename conversation"
  >
    <Pencil size={14} />
  </button>

  <button
    className="history-delete-button"
    onClick={() => deleteChatSession(chat.id)}
    title="Delete conversation"
    aria-label="Delete conversation"
  >
    <X size={15} />
  </button>
</div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )}
</div>



        <div className="sidebar-bottom">
          <div className="security-card">
            <ShieldCheck size={20} />
            <div>
              <strong>Secure Workspace</strong>
              <span>Local demo environment</span>
            </div>
          </div>

          <div className="user-profile">
            <div className="avatar">RC</div>
            <div>
              <strong>RepoChat User</strong>
              <span>Developer</span>
            </div>
          </div>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        <header className="topbar">
          <div className="breadcrumb">
            <Menu size={19} className="mobile-menu" />
            <span>Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <strong>
              {activeView === "repositories"
                ? "Repositories"
                : activeView === "assistant"
                ? "AI Assistant"
                : "Code Explorer"}
            </strong>
          </div>

          <div className="topbar-right">
            <span className="online-indicator"></span>
            <span>Backend connected locally</span>
          </div>
        </header>

        <section className="dashboard-content">

          {/* ======================================
              REPOSITORIES VIEW
          ====================================== */}

          {activeView === "repositories" && (
            <>
              <div className="welcome-section">
                <div className="welcome-tag">
                  <Sparkles size={14} />
                  AI-POWERED CODE INTELLIGENCE
                </div>

                <h1>
                  Understand your codebase,
                  <span> faster with AI.</span>
                </h1>

                <p>
                  Upload your GitHub repository and let RepoChat
                  understand your code, architecture and functions.
                </p>
              </div>

              <div className="upload-card">

                <div className="section-title">
                  <div className="section-icon">
                    <Code2 size={21} />
                  </div>

                  <div>
                    <h2>Connect your repository</h2>
                    <p>Upload your project as a ZIP file to get started.</p>
                  </div>
                </div>

                <div
                  className={`upload-zone ${dragging ? "dragging" : ""}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".zip,application/zip"
                    hidden
                    onChange={handleFileChange}
                  />

                  <div className="upload-icon">
                    <Upload size={29} />
                  </div>

                  <h3>Drag and drop your ZIP file here</h3>
                  <p>or browse files from your computer</p>

                  <button
                    className="browse-button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                  >
                    Browse Files
                  </button>

                  <span className="file-info">
                    ZIP format only | Maximum size 50 MB
                  </span>
                </div>

                {selectedFile && (
                  <div className="selected-file">
                    <div className="file-icon">
                      <FileCode2 size={21} />
                    </div>

                    <div className="file-details">
                      <strong>{selectedFile.name}</strong>
                      <span>
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </div>

                    <button
                      className="remove-file"
                      onClick={() => setSelectedFile(null)}
                      disabled={uploading}
                      aria-label="Remove selected file"
                    >
                      <X size={18} />
                    </button>
                  </div>
                )}

                {error && (
                  <div className="error-message">
                    <AlertCircle size={18} />
                    {error}
                  </div>
                )}

                <button
                  className="upload-button"
                  onClick={handleUpload}
                  disabled={!selectedFile || uploading}
                >
                  {uploading ? (
                    <>
                      <LoaderCircle className="spin" size={19} />
                      Uploading Repository...
                    </>
                  ) : (
                    <>
                      <Upload size={18} />
                      Upload Repository
                    </>
                  )}
                </button>

              </div>

              {repository && (
                <div className="result-card">

                  <div className="result-heading">
                    <div className="success-icon">
                      <CheckCircle2 size={23} />
                    </div>

                    <div>
                      <h2>Repository uploaded successfully!</h2>
                      <p>Your source code has been extracted.</p>
                    </div>
                  </div>

                  <div className="repository-stats">
                    <div className="stat-box">
                      <span>Extracted Files</span>
                      <strong>{repository.total_files}</strong>
                      <small>Source files found</small>
                    </div>

                    <div className="stat-box">
                      <span>Upload Status</span>
                      <strong className="success-text">
                        <CheckCircle2 size={18} />
                        Success
                      </strong>
                      <small>Repository uploaded successfully</small>
                    </div>
                  </div>

                  <div className="file-list-heading">
                    <FolderCode size={18} />
                    Extracted source files
                  </div>

                  <div className="extracted-files">
                    {repository.files.map((file, index) => (
                      <div
                        className="extracted-file"
                        key={`${file}-${index}`}
                      >
                        <FileCode2 size={16} />
                        <span>{file}</span>
                      </div>
                    ))}
                  </div>

                  {repository.total_files > repository.files.length && (
                    <p className="more-files">
                      And {repository.total_files - repository.files.length} more files...
                    </p>
                  )}

                  <div className="repository-id">
                    <span>Repository ID</span>
                    <code>{repository.repository_id}</code>
                  </div>

                  <div className="ai-ready-message">
                    <Sparkles size={17} />
                    Your repository is ready for AI analysis!
                  </div>

                  <div className="explorer-actions">
                    <button
                      className="browse-button"
                      onClick={() => handleNavigation("code")}
                    >
                      <Code2 size={17} />
                      Explore Source Code
                    </button>

                    <button
                      className="browse-button"
                      onClick={() => handleNavigation("assistant")}
                    >
                      <Bot size={17} />
                      Ask AI
                    </button>
                  </div>

                </div>
              )}

              {!repository && (
                <div className="features-section">

                  <div className="feature-card">
                    <div className="feature-icon purple">
                      <Code2 size={22} />
                    </div>
                    <h3>Code Understanding</h3>
                    <p>Understand functions, classes and project structure.</p>
                  </div>

                  <div className="feature-card">
                    <div className="feature-icon blue">
                      <Bot size={22} />
                    </div>
                    <h3>AI Assistance</h3>
                    <p>Ask questions and get intelligent code explanations.</p>
                  </div>

                  <div className="feature-card">
                    <div className="feature-icon green">
                      <ShieldCheck size={22} />
                    </div>
                    <h3>Source Exploration</h3>
                    <p>Open and read files from your uploaded repository.</p>
                  </div>

                </div>
              )}
            </>
          )}

          {/* ======================================
              AI ASSISTANT VIEW
          ====================================== */}

          {activeView === "assistant" && (
            <>
              <div className="welcome-section">
                <div className="welcome-tag">
                  <Sparkles size={14} />
                  GEMINI AI ASSISTANT
                </div>

                <h1>
                  Chat with your
                  <span> codebase.</span>
                </h1>

                <p>
                  Ask questions about your project, features,
                  functions and technologies.
                </p>
              </div>

              {!repository ? (
                <div className="upload-card">
                  <h2>No repository uploaded yet</h2>
                  <p>Upload a ZIP repository before asking questions.</p>

                  <button
                    className="upload-button"
                    onClick={() => setActiveView("repositories")}
                  >
                    <Upload size={18} />
                    Go to Repositories
                  </button>
                </div>
              ) : (
                <div className="chat-card">

                
<div className="chat-header">
  <div className="chat-title-icon">
    <Bot size={23} />
  </div>

  <div>
    <h2>Chat with your Codebase</h2>
    <p>Powered by Google Gemini AI</p>
  </div>
<div className="chat-header-actions">
  <button
    className="export-chat-button"
    onClick={() => exportChat("txt")}
    title="Export as TXT"
  >
    <Download size={15} />
    TXT
  </button>

<button
  className="clear-chat-button"
  onClick={clearCurrentChat}
  title="Clear current conversation"
>
  <X size={15} />
  Clear Chat
</button>
  <button
    className="export-chat-button"
    onClick={() => exportChat("md")}
    title="Export as Markdown"
  >
    <Download size={15} />
    MD
  </button>

  <button
    className="new-chat-button chat-new-button"
    onClick={startNewChat}
  >
    <Plus size={16} />
    New Chat
  </button>
  <span className="chat-status">
    <span className="online-indicator"></span>
    AI Ready
  </span>
</div>
</div>

<div className="chat-messages">

                    {messages.length === 0 && (
                      <div className="chat-welcome">
                        <div className="chat-bot-icon">
                          <Sparkles size={25} />
                        </div>

                        <h3>Ask anything about your code!</h3>

                        <p>
                          I have access to your uploaded repository.
                          Ask me to explain features, functions,
                          technologies or project structure.
                        </p>

                        <div className="suggested-questions">
                          <button
                            onClick={() => setQuestion("Explain what this project does.")}
                          >
                            What does this project do?
                          </button>

                          <button
                            onClick={() => setQuestion("Explain the main features of this project.")}
                          >
                            Explain the main features
                          </button>

                          <button
                            onClick={() => setQuestion("Which technologies are used in this project?")}
                          >
                            What technologies are used?
                          </button>
                        </div>
                      </div>
                    )}

                    {messages.map((message, index) => (
                      <div
                        className={`chat-message ${message.role}`}
                        key={index}
                      >
                        <div className="message-avatar">
                          {message.role === "assistant" ? (
                            <Bot size={19} />
                          ) : (
                            <User size={19} />
                          )}
                        </div>

<div className="message-content">
  {message.role === "assistant" ? (
    <>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children, ...props }) => {
            if (href?.startsWith("#repochat-source/")) {
              const parts = href.split("/");

              const filePath = decodeURIComponent(parts[1]);
              const startLine = Number(parts[2]);
              const endLine = Number(parts[3]);

              return (
                <button
                  type="button"
                  className="source-citation-link"
                  onClick={async () => {
                    setCitationRange({
                      start: startLine,
                      end: endLine
                    });

                    setActiveView("code");
                    await openCodeFile(filePath);
                  }}
                >
                  {children}
                </button>
              );
            }

            return (
              <a href={href} {...props}>
                {children}
              </a>
            );
          }
        }}
      >
        {convertSourceCitations(message.content)}
      </ReactMarkdown>

      <button
        type="button"
        className="copy-answer-button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(message.content);
            alert("Copied!");
          } catch {
            alert("Unable to copy. Please try again.");
          }
        }}
        title="Copy AI response"
      >
        <FileText size={14} />
        Copy
      </button>
    </>
  ) : (
    <p>{message.content}</p>
  )}
</div>

                          </div>
                    ))}

                    {asking && (
                      <div className="chat-message assistant">
                        <div className="message-avatar">
                          <Bot size={19} />
                        </div>

                        <div className="message-content">
                          <strong>RepoChat AI</strong>
                          <p className="typing-message">
                            <LoaderCircle className="spin" size={17} />
                            Analyzing your code...
                          </p>
                        </div>
                      </div>
                    )}

                    <div ref={chatEndRef}></div>
                  </div>

                  {chatError && (
                    <div className="error-message chat-error">
                      <AlertCircle size={18} />
                      {chatError}
                    </div>
                  )}

                  <form className="chat-input-area" onSubmit={handleAsk}>
                    <input
                      type="text"
                      placeholder="Ask anything about your repository..."
                      value={question}
                      onChange={(event) => setQuestion(event.target.value)}
                      disabled={asking}
                    />

                    <button
                      type="submit"
                      disabled={!question.trim() || asking}
                      aria-label="Send question"
                    >
                      {asking ? (
                        <LoaderCircle className="spin" size={19} />
                      ) : (
                        <ArrowUp size={21} />
                      )}
                    </button>
                  </form>

                  <p className="chat-disclaimer">
                    AI-generated responses may contain mistakes. Verify important code changes.
                  </p>

                </div>
              )}
            </>
          )}

          {/* ======================================
              CODE EXPLORER VIEW
          ====================================== */}

          {activeView === "code" && (
            <>
              <div className="welcome-section">
                <div className="welcome-tag">
                  <Code2 size={14} />
                  SOURCE CODE EXPLORER
                </div>

                <h1>
                  Explore your
                  <span> source code.</span>
                </h1>

                <p>
                  Select a file to view its source code directly inside RepoChat.
                </p>
              </div>

              {!repository ? (
                <div className="upload-card">
                  <h2>No repository available</h2>
                  <p>Upload a ZIP repository to explore its source files.</p>

                  <button
                    className="upload-button"
                    onClick={() => setActiveView("repositories")}
                  >
                    <Upload size={18} />
                    Upload Repository
                  </button>
                </div>
              ) : (
                <div className="code-explorer-card">

                  <div className="code-explorer-header">
                    <div>
                      <h2>
                        <FolderCode size={21} />
                        {repository.filename || "Repository"}
                      </h2>
                      <p>
                        {codeFiles.length} source files
                      </p>
                    </div>

                    <button
                      className="browse-button"
                      onClick={loadCodeFiles}
                      disabled={loadingFiles}
                    >
                      {loadingFiles ? (
                        <LoaderCircle size={17} className="spin" />
                      ) : (
                        <FolderCode size={17} />
                      )}
                      Refresh
                    </button>
                  </div>

                  {codeError && (
                    <div className="error-message">
                      <AlertCircle size={18} />
                      {codeError}
                    </div>
                  )}

                  <div className="code-explorer-layout">

                    {/* FILE LIST */}
                    <div className="code-file-panel">
                      <div className="code-panel-heading">
                        <FolderCode size={17} />
                        EXPLORER
                      </div>

                      {loadingFiles ? (
                        <div className="code-empty-state">
                          <LoaderCircle className="spin" size={22} />
                          <p>Loading files...</p>
                        </div>
                      ) : codeFiles.length === 0 ? (
                        <div className="code-empty-state">
                          <FileText size={25} />
                          <p>No source files found.</p>
                        </div>
                      ) : (
                        <div className="code-file-list">
                          {codeFiles.map((filePath) => {
                            const depth = filePath.split("/").length - 1;

                            return (
                              <button
                                key={filePath}
                                className={`code-file-item ${selectedCodeFile === filePath ? "selected" : ""}`}
                                style={{ paddingLeft: `${12 + depth * 14}px` }}
                                onClick={() => openCodeFile(filePath)}
                                disabled={loadingFile}
                                title={filePath}
                              >
                                <FileCode2 size={16} />
                                <span>{filePath.split("/").pop()}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* SOURCE CODE VIEWER */}
                    <div className="code-preview-panel">

                      <div className="code-preview-heading">
                        <div>
                          <FileCode2 size={17} />
                          <span>
                            {selectedCodeFile || "Select a file"}
                          </span>
                        </div>
                      </div>

                      {loadingFile ? (
                        <div className="code-empty-state">
                          <LoaderCircle className="spin" size={25} />
                          <p>Loading source code...</p>
                        </div>
                      ) : selectedCodeFile && !codeError ? (
                        
<pre className="source-code">
  <code>
    {fileContent.split("\n").map((line, index) => {
      const lineNumber = index + 1;

      const isHighlighted =
        citationRange &&
        lineNumber >= citationRange.start &&
        lineNumber <= citationRange.end &&
        selectedCodeFile;

      return (
        <span
          key={index}
          className={`source-line ${
            isHighlighted ? "citation-highlight" : ""
          }`}
        >
          <span className="source-line-number">
            {lineNumber}
          </span>

          <span className="source-line-content">
            {line || " "}
          </span>
        </span>
      );
    })}
  </code>
</pre>

                      ) : (
                        <div className="code-empty-state">
                          <Code2 size={38} />
                          <h3>Welcome to Code Explorer</h3>
                          <p>
                            Select a file from the left panel to view its source code.
                          </p>
                        </div>
                      )}

                    </div>

                  </div>
                </div>
              )}
            </>
          )}

          <footer className="footer">
            RepoChat © 2026 | AI-Powered Codebase Understanding Agent
          </footer>

        </section>
      </main>
    </div>
  );
}

export default App;
