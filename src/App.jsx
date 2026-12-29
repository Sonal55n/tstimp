
import { useState, useRef, useEffect } from "react";
import "./App.css";

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  // Your deployed Render backend URL
  const API = import.meta.env.VITE_API_URL || "https://my-first-backend-mze5.onrender.com";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async () => {
    const text = input.trim();

    if (!text || loading) return;

    const updatedMessages = [
      ...messages,
      { role: "user", content: text }
    ];

    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messages: updatedMessages
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setMessages([
        ...updatedMessages,
        { role: "assistant", content: data.reply }
      ]);

    } catch (error) {
      setMessages([
        ...updatedMessages,
        {
          role: "assistant",
          content: "⚠️ " + error.message
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    if (!loading) setMessages([]);
  };

  return (
    <div className="app">

      <header className="navbar">
        <div className="brand">
          <div className="logo">✦</div>
          <span>Nova<span className="blue">AI</span></span>
        </div>

        <button className="clear-btn" onClick={clearChat}>
          <span>↻</span> New Chat
        </button>
      </header>

      <main className="chat-container">

        {messages.length === 0 ? (
          <div className="welcome">
            <div className="glow-orb">✦</div>

            <p className="small-title">YOUR AI ASSISTANT</p>

            <h1>
              What can I help
              <br />
              <span>you with today?</span>
            </h1>

            <p className="subtitle">
              Ask anything. Explore ideas. Make something amazing.
            </p>

            <div className="suggestions">
              {[
                "Explain React JS simply",
                "Write a Java program",
                "Give me project ideas"
              ].map((item) => (
                <button
                  key={item}
                  onClick={() => setInput(item)}
                >
                  {item} <span>↗</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="messages">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`message ${msg.role}`}
              >
                <div className="avatar">
                  {msg.role === "user" ? "Y" : "✦"}
                </div>

                <div className="message-content">
                  <span className="sender">
                    {msg.role === "user" ? "You" : "Nova AI"}
                  </span>

                  <p>{msg.content}</p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="message assistant">
                <div className="avatar">✦</div>
                <div className="typing">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}

            <div ref={bottomRef}></div>
          </div>
        )}

      </main>

      <footer className="input-area">
        <div className="input-box">
          <textarea
            rows="1"
            placeholder="Message Nova AI..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
          />

          <button
            className="send-btn"
            onClick={sendMessage}
            disabled={!input.trim() || loading}
          >
            ↑
          </button>
        </div>

        <p className="disclaimer">
          Powered by Groq AI · AI can make mistakes
        </p>
      </footer>

    </div>
  );
}

export default App;
