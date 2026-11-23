import "server-only";

/**
 * AI provider settings — SERVER ONLY. The key is read from environment variables and never sent to the browser.
 *
 *   AI_PROVIDER = anthropic | openai | gemini
 *   AI_API_KEY  = the provider's secret key
 *   AI_MODEL    = optional; overrides the default model below (model names change over time — set this
 *                 to a current model from your provider's docs if the default stops working)
 */
export type AiProvider = "anthropic" | "openai" | "gemini";

const DEFAULT_MODELS: Record<AiProvider, string> = {
  anthropic: "claude-haiku-5-5",
  openai: "gpt-4o-mini",
  gemini: "gemini-2.5-flash",
};

function readProvider(): AiProvider | null {
  const value = (process.env.AI_PROVIDER ?? "").trim().toLowerCase();
  return value === "anthropic" || value === "openai" || value === "gemini" ? value : null;
}

export function aiConfig() {
  const provider = readProvider();
  const apiKey = (process.env.AI_API_KEY ?? "").trim();
  return {
    provider,
    apiKey,
    model: (process.env.AI_MODEL ?? "").trim() || (provider ? DEFAULT_MODELS[provider] : ""),
    configured: Boolean(provider && apiKey),
  };
}

export const isAiConfigured = () => aiConfig().configured;

export const AI_SETUP_MESSAGE = "AI writing isn't switched on yet. The site owner needs to add an AI API key (see SETUP).";
