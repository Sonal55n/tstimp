
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || true
}));

app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.send("AI Chatbot Backend is Running!");
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({
        error: "Groq API key is missing"
      });
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Please provide a message"
      });
    }

    const validMessages = messages
      .filter((msg) =>
        ["user", "assistant"].includes(msg.role) &&
        typeof msg.content === "string"
      )
      .slice(-20)
      .map((msg) => ({
        role: msg.role,
        content: msg.content.slice(0, 8000)
      }));

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: "You are a helpful, friendly AI assistant. Give clear, accurate and easy-to-understand answers."
            },
            ...validMessages
          ],
          temperature: 0.7,
          max_tokens: 2048
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Groq API error:", data);
      return res.status(response.status).json({
        error: data.error?.message || "Groq API request failed"
      });
    }

    const reply = data.choices?.[0]?.message?.content;

    res.json({ reply });

  } catch (error) {
    console.error("Chat error:", error);

    res.status(500).json({
      error: "Something went wrong. Please try again."
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
