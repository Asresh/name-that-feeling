import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 8787;
const KEY = process.env.ANTHROPIC_API_KEY;

const SYSTEM =
  "You are an emotional-granularity guide. The user describes a vague feeling, " +
  "a situation, or what their body senses. Respond ONLY with a JSON object, no " +
  "markdown, no backticks, with exactly these keys: " +
  '{"emotion": string (one precise emotion word, prefer a specific term over a broad one), ' +
  '"runnerUp": string (a second plausible emotion word), ' +
  '"why": string (2 sentences, warm, second person), ' +
  '"prompt": string (one short reflective question)}. ' +
  "Never diagnose, never give medical advice, keep it human and grounded.";

app.post("/api/name", async (req, res) => {
  const { description } = req.body || {};
  if (!description || typeof description !== "string") {
    return res.status(400).json({ error: "description required" });
  }
  if (!KEY) {
    return res.status(500).json({ error: "ANTHROPIC_API_KEY not set" });
  }
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system: SYSTEM,
        messages: [{ role: "user", content: description }],
      }),
    });
    const data = await r.json();
    const text = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("")
      .replace(/```json|```/g, "")
      .trim();
    res.json(JSON.parse(text));
  } catch (e) {
    res.status(500).json({ error: "naming failed" });
  }
});

app.listen(PORT, () => console.log(`proxy on http://localhost:${PORT}`));
