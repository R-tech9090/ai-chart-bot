require("dotenv").config();
const express = require("express");
const { WebSocketServer } = require("ws");
const fetch = require("node-fetch");

const app = express();
app.use(express.static("public"));

const PORT = process.env.PORT || 30002;

// Start HTTP server
const server = app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// WebSocket server
const wss = new WebSocketServer({ server });

// Function to ask Gemini AI
async function askAI(message) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.log("Missing API key");
      return "Server error: API key missing.";
    }

    const url =
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: message }]
          }
        ]
      })
    });

    const data = await response.json();
    console.log("Gemini response:", data);

    if (
      data &&
      data.candidates &&
      data.candidates.length > 0 &&
      data.candidates[0].content.parts.length > 0
    ) {
      return data.candidates[0].content.parts[0].text;
    }

    return "AI did not return a valid response.";
  } catch (error) {
    console.log("AI error:", error);
    return "Error contacting AI.";
  }
}

// WebSocket connection
wss.on("connection", (ws) => {
  console.log("User connected");

  ws.on("message", async (message) => {
    const userMessage = message.toString();
    console.log("User:", userMessage);

    try {
      const aiReply = await askAI(userMessage);
      ws.send("AI: " + aiReply);
    } catch (err) {
      console.log("Message handling error:", err);
      ws.send("AI: Something went wrong.");
    }
  });

  ws.on("close", () => {
    console.log("User disconnected");
  });
});