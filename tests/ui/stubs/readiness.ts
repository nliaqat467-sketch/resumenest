export function readinessChecks() {
  return [
    { id: "site_url", label: "Public site address (NEXT_PUBLIC_SITE_URL)", level: "ok", hint: "https://example.com" },
    { id: "ai", label: "AI provider", level: "warn", hint: "Set AI_PROVIDER and AI_API_KEY." },
    { id: "service_role", label: "Server key (SUPABASE_SERVICE_ROLE_KEY)", level: "error", hint: "Needed for payments." },
  ];
}
