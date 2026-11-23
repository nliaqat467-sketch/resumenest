import type { AIProvider } from "./types";

export class AINotConfiguredError extends Error {
  constructor() {
    super("No AI provider is configured yet. This arrives in a later development phase.");
    this.name = "AINotConfiguredError";
  }
}

/** Phase 1 placeholder: always throws. Replace with a real provider later. */
export function getAIProvider(): AIProvider {
  throw new AINotConfiguredError();
}
