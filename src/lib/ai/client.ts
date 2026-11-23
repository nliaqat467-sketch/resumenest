import "server-only";
import { aiConfig } from "@/lib/ai/config";

export type AiErrorCode = "not_configured" | "rate_limited" | "timeout" | "provider_error" | "bad_output" | "refused";

export class AiError extends Error {
  constructor(
    public code: AiErrorCode,
    message: string,
  ) {
    super(message);
  }
}

interface GenerateInput {
  system: string;
  prompt: string;
  maxTokens?: number;
  /** Admin → Settings model override (empty = AI_MODEL env or the provider default). */
  modelOverride?: string;
}

export interface AiUsage {
  inputTokens: number;
  outputTokens: number;
  model: string;
}

const TIMEOUT_MS = 45_000;

/** One request to the configured provider. Retries once on rate limits / server errors. Returns text + token usage. */
export async function generateText({ system, prompt, maxTokens = 900, modelOverride }: GenerateInput): Promise<{ text: string; usage: AiUsage }> {
  const base = aiConfig();
  const config = { ...base, model: modelOverride?.trim() || base.model };
  if (!config.configured || !config.provider) throw new AiError("not_configured", "AI is not configured.");

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const request = buildRequest(config.provider, config.apiKey, config.model, system, prompt, maxTokens);
      const response = await fetch(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(request.body), signal: controller.signal, cache: "no-store" });
      if (response.status === 429 || response.status >= 500) {
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 1200));
          continue;
        }
        throw new AiError(response.status === 429 ? "rate_limited" : "provider_error", "The AI service is busy. Please try again in a minute.");
      }
      if (!response.ok) {
        // 400/401/403/404: wrong key, wrong model name, etc. Details go to the server log only (never the key).
        console.error(`[ai] ${config.provider} returned ${response.status}: ${(await response.text()).slice(0, 300)}`);
        throw new AiError("provider_error", "The AI service rejected the request. The site owner should check the AI settings.");
      }
      const json = await response.json();
      const text = readText(config.provider, json);
      if (!text.trim()) throw new AiError("bad_output", "The AI returned an empty answer. Please try again.");
      return { text, usage: { ...readUsage(config.provider, json), model: config.model } };
    } catch (error) {
      if (error instanceof AiError) throw error;
      if ((error as Error)?.name === "AbortError") throw new AiError("timeout", "The AI took too long to answer. Please try again.");
      if (attempt === 0) continue;
      throw new AiError("provider_error", "Couldn't reach the AI service. Please try again.");
    } finally {
      clearTimeout(timer);
    }
  }
  throw new AiError("provider_error", "Couldn't reach the AI service. Please try again.");
}

function buildRequest(provider: string, key: string, model: string, system: string, prompt: string, maxTokens: number): { url: string; headers: Record<string, string>; body: unknown } {
  if (provider === "anthropic") {
    return {
      url: "https://api.anthropic.com/v1/messages",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: { model, max_tokens: maxTokens, system, messages: [{ role: "user", content: prompt }] },
    };
  }
  if (provider === "openai") {
    return {
      url: "https://api.openai.com/v1/chat/completions",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: { model, max_tokens: maxTokens, messages: [{ role: "system", content: system }, { role: "user", content: prompt }] },
    };
  }
  return {
    url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: maxTokens } },
  };
}

function readText(provider: string, json: unknown): string {
  const data = json as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (provider === "anthropic") return (data?.content ?? []).filter((part: { type: string }) => part.type === "text").map((part: { text: string }) => part.text).join("");
  if (provider === "openai") return data?.choices?.[0]?.message?.content ?? "";
  return (data?.candidates?.[0]?.content?.parts ?? []).map((part: { text?: string }) => part.text ?? "").join("");
}

function readUsage(provider: string, json: unknown): { inputTokens: number; outputTokens: number } {
  const data = json as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const n = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : 0);
  if (provider === "anthropic") return { inputTokens: n(data?.usage?.input_tokens), outputTokens: n(data?.usage?.output_tokens) };
  if (provider === "openai") return { inputTokens: n(data?.usage?.prompt_tokens), outputTokens: n(data?.usage?.completion_tokens) };
  return { inputTokens: n(data?.usageMetadata?.promptTokenCount), outputTokens: n(data?.usageMetadata?.candidatesTokenCount) };
}

/** Pulls the first JSON object out of a model answer (handles ```json fences and extra text). */
export function extractJson(text: string): unknown {
  const cleaned = text.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) throw new AiError("bad_output", "The AI answer couldn't be read. Please try again.");
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    throw new AiError("bad_output", "The AI answer couldn't be read. Please try again.");
  }
}
