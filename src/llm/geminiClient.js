import fs from "node:fs";
import path from "node:path";

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith("\"") && trimmed.endsWith("\"")) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const equalsIndex = trimmed.indexOf("=");
    if (equalsIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, equalsIndex).trim();
    const value = stripQuotes(trimmed.slice(equalsIndex + 1));
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

export function loadEnvironment(projectRoot) {
  const candidates = [
    path.join(projectRoot, ".env.local"),
    path.join(projectRoot, ".env"),
    path.resolve(projectRoot, "../chatbot-app/.env.local"),
    path.resolve(projectRoot, "../chatbot-app/.env")
  ];

  for (const filePath of candidates) {
    loadEnvFile(filePath);
  }
}

export class GeminiClient {
  constructor({ projectRoot, model } = {}) {
    if (projectRoot) {
      loadEnvironment(projectRoot);
    }

    this.model = model || process.env.GEMINI_MODEL || "gemini-2.0-flash";
    this.apiKey = process.env.GOOGLE_API_KEY;
    this.offline = process.env.SCALER_AGENT_OFFLINE === "1" || !this.apiKey;
  }

  isAvailable() {
    return !this.offline && Boolean(this.apiKey) && typeof fetch === "function";
  }

  getModeLabel() {
    if (process.env.SCALER_AGENT_OFFLINE === "1") {
      return "offline demo mode";
    }
    return this.isAvailable() ? `Gemini (${this.model})` : "offline fallback";
  }

  async generateText({ system, prompt, temperature = 0.35, maxOutputTokens = 900 }) {
    if (!this.isAvailable()) {
      return null;
    }

    const endpoint =
      `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent` +
      `?key=${encodeURIComponent(this.apiKey)}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: system }]
        },
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          temperature,
          maxOutputTokens
        }
      })
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Gemini request failed (${response.status}): ${body.slice(0, 240)}`);
    }

    const data = await response.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    return parts
      .map((part) => part.text || "")
      .join("")
      .trim();
  }
}
