import { req } from "./state";
export async function cookies() {
  return {
    get: (name: string) => (req.cookies.has(name) ? { name, value: req.cookies.get(name)!.value } : undefined),
    getAll: () => [...req.cookies].map(([name, c]) => ({ name, value: c.value })),
    set: (name: string, value: string, options?: Record<string, unknown>) => {
      if (options?.maxAge === 0 || value === "") req.cookies.delete(name);
      else req.cookies.set(name, { value, options });
    },
    delete: (name: string) => req.cookies.delete(name),
  };
}
export async function headers() {
  return { get: (name: string) => req.headers.get(name.toLowerCase()) ?? null };
}
