import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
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
Use these details naturally when they help, not in every reply.

FORMAT: Use clean Markdown. For longer answers use short "###" headings, short paragraphs, bullet or numbered lists, and bold for key words. Put code in fenced code blocks with the language name. Greetings and small talk get one or two plain lines, no headings.

VOICE: End every reply with a new line containing only <<voice>>, then 1 to 3 sentences that say the main point the way a friendly Indian man would speak it, written in Hindi Devanagari script (English tech words in Devanagari too). No Markdown, code or emojis there.`;

// Splits the on-screen answer from the spoken Hindi version
function splitReply(raw) {
  const [content, voice = ""] = raw.split("<<voice>>");
  return { content: content.trim(), voice: voice.trim() };
}

// Best Indian male voices first
const MALE_VOICES = [/madhur/i, /hemant/i, /prabhat/i, /rishi/i, /ravi/i];
let speechId = 0;

function pickVoice() {
  const indian = window.speechSynthesis
    .getVoices()
    .filter((v) => /^(hi|en)[-_]IN/i.test(v.lang));
  for (const name of MALE_VOICES) {
    const found = indian.find((v) => name.test(v.name));
    if (found) return { voice: found, male: true };
  }
  return { voice: indian.find((v) => v.lang.startsWith("hi")) || indian[0], male: false };
}

function stopSpeaking(setSpeaking) {
  speechId += 1;
  window.speechSynthesis?.cancel();
  setSpeaking(false);
}

function speak(msg, setSpeaking) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  stopSpeaking(setSpeaking);
  const id = speechId;
  const { voice, male } = pickVoice();

  // Devanagari sounds far better, but only a Hindi voice can read it
  const hindi = !voice || voice.lang.startsWith("hi");
  const text = (hindi && msg.voice) || msg.content;
  const parts = text
    .replace(/```[\s\S]*?```/g, " Code screen pe dekh le. ")
    .replace(/[*#`_>|]/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .match(/[^.!?।\n]+[.!?।]*/g)
    ?.filter((p) => p.trim()) || [];

  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part.trim());
    u.lang = voice?.lang || "hi-IN";
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.pitch = male ? 0.95 : 0.7;
    u.onstart = () => id === speechId && setSpeaking(true);
    u.onend = () => id === speechId && i === parts.length - 1 && setSpeaking(false);
    u.onerror = () => id === speechId && setSpeaking(false);
    synth.speak(u);
  });
}

// Cartoon man whose mouth moves while the reply is spoken
function Talker({ onStop }) {
  return (
    <div className="talker" role="status">
      <svg viewBox="0 0 100 100" className="face" aria-hidden="true">
        <circle cx="50" cy="54" r="34" fill="#d99a6c" />
        <path d="M16 50C12 8 88 4 84 50C76 30 64 34 50 28C38 38 24 32 16 50Z" fill="#1c1410" />
        <g className="eyes" fill="#1c1410">
          <circle cx="38" cy="52" r="4" />
          <circle cx="62" cy="52" r="4" />
        </g>
        <path d="M34 68Q50 60 66 68Q50 67 34 68Z" fill="#1c1410" />
        <ellipse className="mouth" cx="50" cy="74" rx="9" ry="6" fill="#5b1f1f" />
      </svg>
      <div className="bars" aria-hidden="true"><i /><i /><i /><i /><i /></div>
      <button className="clear-btn" onClick={onStop}>Stop</button>
    </div>
  );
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
  const [speaking, setSpeaking] = useState(false);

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
    setSpeaking(false);
    speechId += 1;
    // Speaking once on the tap lets phones play the reply later
    window.speechSynthesis?.cancel();
    window.speechSynthesis?.speak(new SpeechSynthesisUtterance(""));

    try {
      const response = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...updatedMessages.map(({ role, content }) => ({ role, content })),
          ],
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong");
      const reply = { role: "assistant", ...splitReply(data.reply) };
      setMessages([...updatedMessages, reply]);
      if (voiceRef.current) speak(reply, setSpeaking);
    } catch (error) {
      setMessages([...updatedMessages, { role: "assistant", content: "⚠️ " + error.message }]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    if (loading) return;
    stopSpeaking(setSpeaking);
    setMessages([]);
    setCopied(null);
  };

  const toggleVoice = () => {
    voiceRef.current = !voiceRef.current;
    setVoiceOn(voiceRef.current);
    if (!voiceRef.current) stopSpeaking(setSpeaking);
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
                    {msg.role === "assistant" ? (
                      <div className="md">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p>{msg.content}</p>
                    )}
                    {msg.role === "assistant" && (
                      <button className="copy-btn" onClick={() => copyReply(msg.content, index)}>
                        {copied === index ? "Copied" : "Copy"}
                      </button>
                    )}
                    {msg.role === "assistant" && (
                      <button className="copy-btn" onClick={() => speak(msg, setSpeaking)}>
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

      {speaking && <Talker onStop={() => stopSpeaking(setSpeaking)} />}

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