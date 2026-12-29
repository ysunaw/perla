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

export const FALLBACK_GEMINI_MODEL = "gemini-3.5-flash-lite";

function readEnvLocalVar(varNames: string[]): string | undefined {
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
      if (varNames.includes(k)) {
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

export function getGeminiModel(): string {
  const configured =
    process.env.GEMINI_MODEL?.trim() || readEnvLocalVar(["GEMINI_MODEL"]);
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

export function getGeminiApiKey(): string | undefined {
  const key =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    readEnvLocalVar(["GEMINI_API_KEY", "GOOGLE_API_KEY"]);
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
 * so local development switches to live Gemini immediately without restarting Next.js.
 */
export function saveLocalGeminiApiKey(
  apiKey: string,
  verifiedModel?: string
): boolean {
  const cleaned = apiKey.trim();
  const modelToSave = verifiedModel?.trim() || getGeminiModel();
  process.env.GEMINI_API_KEY = cleaned;
  process.env.GEMINI_MODEL = modelToSave;
  try {
    const envPath = path.join(process.cwd(), ".env.local");
    const existing = fs.existsSync(envPath)
      ? fs.readFileSync(envPath, "utf8")
      : "";
    const lines = existing
      .split(/\r?\n/)
      .filter(
        (line) =>
          !/^\s*(GEMINI_API_KEY|GOOGLE_API_KEY|GEMINI_MODEL)\s*=/.test(line)
      );
    while (lines.length > 0 && lines[lines.length - 1].trim() === "") {
      lines.pop();
    }
    lines.push(`GEMINI_API_KEY=${cleaned}`);
    lines.push(`GEMINI_MODEL=${modelToSave}`);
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

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function isRetryableModelError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("timed out") ||
    msg.includes("high demand") ||
    msg.includes("service_unavailable") ||
    msg.includes("503") ||
    msg.includes("429") ||
    msg.includes("rate limit") ||
    msg.includes("quota") ||
    msg.includes("overloaded")
  );
}

function getCandidateModels(): string[] {
  const primary = getGeminiModel();
  const list = [primary, FALLBACK_GEMINI_MODEL];
  return Array.from(new Set(list));
}

/**
 * Verifies a Gemini API key by running a minimal Interactions API call,
 * automatically falling back to gemini-3.5-flash-lite if the primary model
 * is experiencing Free Tier demand spikes.
 */
export async function testGeminiConnection(
  apiKey?: string
): Promise<{ ok: true; model: string } | { ok: false; error: string }> {
  const ai = getClient(apiKey);
  const candidates = getCandidateModels();
  let lastError = "Could not verify your Gemini API key.";

  for (const model of candidates) {
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model,
          input: "Reply with the single word: ready",
          store: false,
          generation_config: {
            temperature: 0,
            max_output_tokens: 64,
          },
        }),
        7000,
        model
      );
      if (interaction.output_text || interaction.status === "completed") {
        return { ok: true, model };
      }
      return { ok: true, model };
    } catch (err) {
      lastError =
        err instanceof Error
          ? err.message
          : "Could not verify your Gemini API key.";
      if (!isRetryableModelError(err)) {
        return { ok: false, error: lastError };
      }
    }
  }

  return { ok: false, error: lastError };
}

/**
 * Generates strict structured JSON from Gemini using the modern Interactions API
 * (`client.interactions.create`) with optional Google Search / URL Context / Google Maps tools,
 * automatically falling back to gemini-3.5-flash-lite if the primary model is throttled/busy.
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
  const candidates = getCandidateModels();
  const hasTools = Boolean(options.tools && options.tools.length > 0);
  let lastErr: unknown;

  // Build ordered attempts:
  // 1. Primary configured model (with tools if requested, quick timeout so Free Tier doesn't stall)
  // 2. Same/fallback model without external search tools (fast ~1-2s structured JSON)
  const attempts: { model: string; useTools: boolean; timeoutMs: number }[] = [];
  for (const model of candidates) {
    if (hasTools) {
      attempts.push({ model, useTools: true, timeoutMs: 9000 });
    }
    attempts.push({ model, useTools: false, timeoutMs: 20000 });
  }

  for (let i = 0; i < attempts.length; i++) {
    const { model, useTools, timeoutMs } = attempts[i];
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model,
          system_instruction: options.systemInstruction,
          input: options.prompt,
          ...(useTools && options.tools ? { tools: options.tools } : {}),
          generation_config: {
            temperature: options.temperature ?? 0.35,
          },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: options.responseSchema,
          },
          store: false,
        }),
        timeoutMs,
        `${model}${useTools ? "+tools" : ""}`
      );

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
    } catch (err) {
      lastErr = err;
      const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      const canFallback =
        i < attempts.length - 1 &&
        (isRetryableModelError(err) ||
          (useTools && (msg.includes("tool") || msg.includes("search") || msg.includes("grounding"))));
      if (canFallback) {
        continue;
      }
      throw err;
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error("Gemini request failed. Please try again.");
}
