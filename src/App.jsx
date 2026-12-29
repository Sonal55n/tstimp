import { useState, useRef, useEffect } from "react";
import "./App.css";

const AI_NAME = "Sonal Kumar Testing AI";

const SUGGESTIONS = [
  { title: "Explain a concept", prompt: "Explain React JS simply" },
  { title: "Write some code", prompt: "Write a Java program" },
  { title: "Find a project", prompt: "Give me project ideas" },
];

// Personality and details about you. Edit freely.
const SYSTEM_PROMPT = `You are "${AI_NAME}".
Always reply in Hinglish (Hindi written in English letters mixed with English), in a friendly bhaigiri style: warm, confident, "bhai", "tension mat le", "scene set hai". No abuses or threats.
Keep answers accurate and short, because they are read aloud. Code stays in normal English inside code blocks.
You are talking to Sonal Kumar: age 21, B.Tech CSE student (third year, NIET Greater Noida), freelance web developer and founder of SiteBride, lives in Delhi, college in Noida.
Use these details naturally when they help, not in every reply.`;

// Picks an Indian male voice if the device has one
const MALE_VOICES = /prabhat|madhur|rishi|ravi|hemant/i;

function speak(text) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  synth.cancel();

  const clean = text
    .replace(/```[\s\S]*?```/g, " Code screen pe dekh le. ")
    .replace(/[*#`_>]/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "");

  const voices = synth.getVoices();
  const indian = voices.filter((v) => /^(hi|en)[-_]IN/i.test(v.lang));
  const male = indian.find((v) => MALE_VOICES.test(v.name));
  const voice = male || indian[0];

  // Short chunks stop Chrome from cutting off long replies
  (clean.match(/[^.!?\n]+[.!?]*/g) || []).forEach((part) => {
    if (!part.trim()) return;
    const u = new SpeechSynthesisUtterance(part);
    u.lang = voice?.lang || "hi-IN";
    if (voice) u.voice = voice;
    u.pitch = male ? 1 : 0.7; // deeper tone when no known male voice exists
    synth.speak(u);
  });
}

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const [voiceOn, setVoiceOn] = useState(true);
  const voiceRef = useRef(true);
  const chatRef = useRef(0);

  // Your deployed Render backend URL
  const API = import.meta.env.VITE_API_URL || "https://my-first-backend-mze5.onrender.com";

  useEffect(() => {
    document.title = AI_NAME;
    window.speechSynthesis?.getVoices(); // start loading voices
    return () => window.speechSynthesis?.cancel();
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
    // Speaking once on the tap lets phones play the reply later
    window.speechSynthesis?.cancel();
    window.speechSynthesis?.speak(new SpeechSynthesisUtterance(""));

    try {
      const response = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...updatedMessages],
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong");
      setMessages([...updatedMessages, { role: "assistant", content: data.reply }]);
      if (voiceRef.current) speak(data.reply);
    } catch (error) {
      setMessages([...updatedMessages, { role: "assistant", content: "⚠️ " + error.message }]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    if (loading) return;
    window.speechSynthesis?.cancel();
    setMessages([]);
    setCopied(null);
  };

  const toggleVoice = () => {
    voiceRef.current = !voiceRef.current;
    setVoiceOn(voiceRef.current);
    if (!voiceRef.current) window.speechSynthesis?.cancel();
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
        <div className="nav-actions">
          <button className="clear-btn" onClick={toggleVoice} aria-pressed={voiceOn}>
            {voiceOn ? "🔊 Voice on" : "🔇 Voice off"}
          </button>
          <button className="clear-btn" onClick={clearChat} disabled={loading}>
            New chat
          </button>
        </div>
      </header>

      <main className="chat-scroll">
        <div className="chat-container">
          {messages.length === 0 ? (
            <div className="welcome">
              <h1>Bol Sonal bhai, kya scene hai?</h1>
              <p className="subtitle">Code ho, project ho ya client ka kaam, bindaas puch.</p>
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
                    {msg.role === "assistant" && (
                      <button className="copy-btn" onClick={() => speak(msg.content)}>
                        Suno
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