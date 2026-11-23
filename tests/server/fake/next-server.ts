export class FakeCookies {
  jar = new Map<string, { value: string; options?: Record<string, unknown> }>();
  constructor(init?: [string, string][]) { for (const [k, v] of init ?? []) this.jar.set(k, { value: v }); }
  get(name: string) { const c = this.jar.get(name); return c ? { name, value: c.value } : undefined; }
  getAll() { return [...this.jar].map(([name, c]) => ({ name, value: c.value })); }
  set(name: string, value: string, options?: Record<string, unknown>) { this.jar.set(name, { value, options }); }
  delete(name: string) { this.jar.delete(name); }
}
export class NextResponse {
  status = 200;
  location: string | null = null;
  headers = new Map<string, string>();
  cookies = new FakeCookies();
  constructor(public body?: string, init?: { status?: number; headers?: Record<string, string> }) {
    this.status = init?.status ?? 200;
    for (const [k, v] of Object.entries(init?.headers ?? {})) this.headers.set(k.toLowerCase(), v);
  }
  static next(_init?: unknown) { return new NextResponse(); }
  static redirect(url: string | URL) { const r = new NextResponse(undefined, { status: 307 }); r.location = String(url); return r; }
  static rewrite(url: string | URL, init?: { status?: number; headers?: Record<string, string> }) { const r = new NextResponse(undefined, init); r.headers.set("x-rewrite", String(url)); return r; }
  static json(body: unknown, init?: { status?: number; headers?: Record<string, string> }) { return new NextResponse(JSON.stringify(body), init); }
}
