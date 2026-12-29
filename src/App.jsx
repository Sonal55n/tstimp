import { useState, useRef, useEffect } from "react";
import "./App.css";

const AI_NAME = "Sonal Kumar Testing AI";

const SUGGESTIONS = [
  { title: "Explain a concept", prompt: "Explain React JS simply" },
  { title: "Write some code", prompt: "Write a Java program" },
  { title: "Find a project", prompt: "Give me project ideas" },
];

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Your deployed Render backend URL
  const API = import.meta.env.VITE_API_URL || "https://my-first-backend-mze5.onrender.com";

  useEffect(() => {
    document.title = AI_NAME;
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Grow the text box with its content
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [input]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const updatedMessages = [...messages, { role: "user", content: text }];
    setMessages(updatedMessages);
    setInput("");
    setCopied(null);
    setLoading(true);

    try {
      const response = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong");
      setMessages([...updatedMessages, { role: "assistant", content: data.reply }]);
    } catch (error) {
      setMessages([...updatedMessages, { role: "assistant", content: "⚠️ " + error.message }]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    if (loading) return;
    setMessages([]);
    setCopied(null);
  };

  const pickSuggestion = (prompt) => {
    setInput(prompt);
    inputRef.current?.focus();
  };

  const copyReply = async (content, index) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(index);
    } catch {
      setCopied(null);
    }
  };

  return (
    <div className="app">
      <header className="navbar">
        <div className="brand">
          <div className="logo">SK</div>
          <span>{AI_NAME}</span>
        </div>
        <button className="clear-btn" onClick={clearChat} disabled={loading}>
          New chat
        </button>
      </header>

      <main className="chat-scroll">
        <div className="chat-container">
          {messages.length === 0 ? (
            <div className="welcome">
              <h1>What can I help you with today?</h1>
              <p className="subtitle">Ask a question, get code, or think through an idea.</p>
              <div className="suggestions">
                {SUGGESTIONS.map(({ title, prompt }) => (
                  <button key={prompt} onClick={() => pickSuggestion(prompt)}>
                    <strong>{title}</strong>
                    <span>{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((msg, index) => (
                <div key={index} className={`message ${msg.role}`}>
                  {msg.role === "assistant" && <div className="avatar">SK</div>}
                  <div className="message-content">
                    {msg.role === "assistant" && <span className="sender">{AI_NAME}</span>}
                    <p>{msg.content}</p>
                    {msg.role === "assistant" && (
                      <button className="copy-btn" onClick={() => copyReply(msg.content, index)}>
                        {copied === index ? "Copied" : "Copy"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="message assistant">
                  <div className="avatar">SK</div>
                  <div className="typing" aria-label="Writing a reply">
                    <span></span><span></span><span></span>
                  </div>
                </div>
              )}
              <div ref={bottomRef}></div>
            </div>
          )}
        </div>
      </main>

      <footer className="input-area">
        <div className="input-box">
          <textarea
            ref={inputRef}
            rows="1"
            aria-label="Message"
            placeholder={`Message ${AI_NAME}`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                sendMessage();
              }
            }}
          />
          <button
            className="send-btn"
            onClick={sendMessage}
            disabled={!input.trim() || loading}
            aria-label="Send message"
          >
            ↑
          </button>
        </div>
        <p className="disclaimer">Powered by Groq. AI can make mistakes.</p>
      </footer>
    </div>
  );
}

export default App;