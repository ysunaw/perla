import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";

export const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";

export type JsonSchemaObject = Record<string, unknown>;

export type GeminiToolConfig =
  | { type: "google_search" }
  | { type: "url_context" }
  | {
      type: "google_maps";
      latitude?: number;
      longitude?: number;
      enable_widget?: boolean;
    };

const DEPRECATED_MODEL_PREFIXES = ["gemini-2.5", "gemini-2.0", "gemini-1.5", "gemini-1.0"];

export function getGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  if (!configured) return DEFAULT_GEMINI_MODEL;
  if (
    DEPRECATED_MODEL_PREFIXES.some((prefix) =>
      configured.toLowerCase().startsWith(prefix)
    )
  ) {
    return DEFAULT_GEMINI_MODEL;
  }
  return configured;
}

function readEnvLocalKey(): string | undefined {
  try {
    const envPath = path.join(process.cwd(), ".env.local");
    if (!fs.existsSync(envPath)) return undefined;
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const k = trimmed.slice(0, eq).trim();
      if (k === "GEMINI_API_KEY" || k === "GOOGLE_API_KEY") {
        const val = trimmed
          .slice(eq + 1)
          .trim()
          .replace(/^["']|["']$/g, "");
        if (val) return val;
      }
    }
  } catch {
    // ignore read errors on read-only serverless filesystems
  }
  return undefined;
}

export function getGeminiApiKey(): string | undefined {
  const key =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    readEnvLocalKey();
  if (!key || key.length < 10 || key.startsWith("your_")) {
    return undefined;
  }
  return key;
}

export function isGeminiConfigured(): boolean {
  return Boolean(getGeminiApiKey());
}

/**
 * Persists a verified GEMINI_API_KEY into `.env.local` (gitignored) and live process.env
 * so local development switches to live Gemini 4 immediately without restarting Next.js.
 */
export function saveLocalGeminiApiKey(apiKey: string): boolean {
  const cleaned = apiKey.trim();
  process.env.GEMINI_API_KEY = cleaned;
  try {
    const envPath = path.join(process.cwd(), ".env.local");
    const existing = fs.existsSync(envPath)
      ? fs.readFileSync(envPath, "utf8")
      : "";
    const lines = existing
      .split(/\r?\n/)
      .filter((line) => !/^\s*(GEMINI_API_KEY|GOOGLE_API_KEY)\s*=/.test(line));
    while (lines.length > 0 && lines[lines.length - 1].trim() === "") {
      lines.pop();
    }
    lines.push(`GEMINI_API_KEY=${cleaned}`);
    if (!lines.some((line) => /^\s*GEMINI_MODEL\s*=/.test(line))) {
      lines.push(`GEMINI_MODEL=${DEFAULT_GEMINI_MODEL}`);
    }
    fs.writeFileSync(envPath, `${lines.join("\n")}\n`, "utf8");
    return true;
  } catch {
    // In serverless environments (Vercel), filesystem is read-only — env var must be set in host dashboard
    return false;
  }
}

export function clearLocalGeminiApiKey(): void {
  delete process.env.GEMINI_API_KEY;
  delete process.env.GOOGLE_API_KEY;
  try {
    const envPath = path.join(process.cwd(), ".env.local");
    if (!fs.existsSync(envPath)) return;
    const lines = fs
      .readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .filter((line) => !/^\s*(GEMINI_API_KEY|GOOGLE_API_KEY)\s*=/.test(line));
    fs.writeFileSync(envPath, `${lines.join("\n").trim()}\n`, "utf8");
  } catch {
    // ignore on read-only hosts
  }
}

function getClient(explicitApiKey?: string): GoogleGenAI {
  const apiKey = explicitApiKey?.trim() || getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Connect your Google AI Studio key in Settings or .env.local."
    );
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * Verifies a Gemini API key by running a minimal `gemini-4-hydrogen` Interactions API call.
 */
export async function testGeminiConnection(
  apiKey?: string
): Promise<{ ok: true; model: string } | { ok: false; error: string }> {
  try {
    const ai = getClient(apiKey);
    const model = getGeminiModel();
    const interaction = await ai.interactions.create({
      model,
      input: "Reply with the single word: ready",
      store: false,
      generation_config: {
        temperature: 0,
        max_output_tokens: 16,
      },
    });
    if (interaction.output_text) {
      return { ok: true, model };
    }
    return { ok: true, model };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Could not verify your Gemini API key.",
    };
  }
}

/**
 * Generates strict structured JSON from Gemini 4 using the modern Interactions API
 * (`client.interactions.create`) with optional Google Search / URL Context / Google Maps tools.
 */
export async function generateStructuredJson<T>(options: {
  systemInstruction: string;
  prompt: string;
  responseSchema: JsonSchemaObject;
  temperature?: number;
  tools?: GeminiToolConfig[];
  apiKey?: string;
}): Promise<T> {
  const ai = getClient(options.apiKey);
  const model = getGeminiModel();

  const interaction = await ai.interactions.create({
    model,
    system_instruction: options.systemInstruction,
    input: options.prompt,
    ...(options.tools && options.tools.length > 0
      ? { tools: options.tools }
      : {}),
    generation_config: {
      temperature: options.temperature ?? 0.35,
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: options.responseSchema,
    },
    store: false,
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error("Gemini returned malformed JSON. Please try again.");
  }
}
