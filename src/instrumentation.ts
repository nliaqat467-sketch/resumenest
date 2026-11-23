/**
 * Server error logging (Next.js instrumentation hook).
 * Every unhandled server error is written as one JSON line to the server log (Vercel → Logs,
 * or your host's log viewer). If ERROR_WEBHOOK_URL is set (Slack / Discord / Teams incoming
 * webhook), a short alert is also posted there. No request bodies, cookies or user data are sent.
 */
export async function register() {}

const recent = new Map<string, number>();

export async function onRequestError(
  error: unknown,
  request: { path: string; method: string },
  context: { routerKind: string; routePath: string; routeType: string },
) {
  const err = error as { message?: string; digest?: string; name?: string };
  const entry = {
    level: "error",
    time: new Date().toISOString(),
    name: err?.name ?? "Error",
    message: String(err?.message ?? error).slice(0, 500),
    digest: err?.digest,
    method: request.method,
    path: request.path.split("?")[0],
    route: context.routePath,
    type: context.routeType,
  };
  console.error(JSON.stringify(entry));

  const hook = process.env.ERROR_WEBHOOK_URL;
  if (!hook || !/^https:\/\//.test(hook)) return;
  // At most one alert per route per 5 minutes, so an outage doesn't flood the channel.
  const key = `${entry.route}:${entry.message.slice(0, 80)}`;
  const last = recent.get(key) ?? 0;
  if (Date.now() - last < 5 * 60_000) return;
  recent.set(key, Date.now());
  const text = `Server error on ${entry.method} ${entry.path}: ${entry.message}${entry.digest ? ` (digest ${entry.digest})` : ""}`;
  try {
    await fetch(hook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, content: text }) });
  } catch {
    /* never let alerting break the request */
  }
}
