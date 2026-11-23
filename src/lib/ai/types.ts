/**
 * AI — contracts for the future AI writing tools.
 * No AI provider is connected in Phase 1. In a later phase, create a provider
 * (for example `anthropic.ts`) that implements `AIProvider` and return it from
 * `getAIProvider()` in `provider.ts`. UI components should only depend on this
 * interface so the provider can be swapped without touching the interface.
 */

export interface SummaryRequest {
  jobTitle: string;
  yearsOfExperience?: number;
  keySkills?: string[];
  tone?: "professional" | "confident" | "friendly";
}

export interface ExperienceRequest {
  role: string;
  company: string;
  notes: string;
}

export interface AtsCheckRequest {
  resumeText: string;
  jobDescription?: string;
}

export interface AtsCheckResult {
  score: number;
  strengths: string[];
  issues: string[];
  missingKeywords: string[];
}

export interface AIProvider {
  generateSummary(input: SummaryRequest): Promise<string>;
  writeExperienceBullets(input: ExperienceRequest): Promise<string[]>;
  suggestSkills(jobTitle: string): Promise<string[]>;
  enhanceText(text: string): Promise<string>;
  generateCoverLetter(resumeText: string, jobDescription: string): Promise<string>;
  checkAts(input: AtsCheckRequest): Promise<AtsCheckResult>;
}
