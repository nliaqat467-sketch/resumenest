/** Simulates a server redirect inside the static test harness. */
export function nav(path: string) {
  const [page, query] = path.split("?");
  window.location.href = `index.html?page=${encodeURIComponent(page)}${query ? `&q=${encodeURIComponent(query)}` : ""}`;
  return new Promise<never>(() => {});
}
export const wait = (ms = 400) => new Promise((r) => setTimeout(r, ms));
