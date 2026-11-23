import { RedirectSignal } from "./fake/next-navigation";
import { FakeCookies } from "./fake/next-server";
import { registerAction, loginAction } from "@/app/(auth)/actions";
import { middleware } from "@/middleware";
import { selectTemplateAction } from "@/app/templates/actions";
import { getLibraryViewer, getTemplatePopularity } from "@/lib/data/templates";
import { initialActionState } from "@/lib/flash-shared";
const out: [boolean, string][] = [];
const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
(async () => {
  const make = (u: URL): URL & { clone: () => URL } => Object.assign(u, { clone: () => make(new URL(u.toString())) });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const res = (await middleware({ nextUrl: make(new URL("http://localhost:3000/dashboard")), cookies: new FakeCookies() } as any)) as unknown as { location: string };
  out.push([res.location === "http://localhost:3000/login?reason=setup", "not configured: /dashboard stays closed (→ /login?reason=setup)"]);
  let s;
  try { s = await registerAction(initialActionState, fd({ fullName: "Test User", email: "t@example.com", password: "Str0ng!Pass", confirmPassword: "Str0ng!Pass", country: "Pakistan", terms: "on" })); } catch (e) { if (!(e instanceof RedirectSignal)) throw e; }
  out.push([s?.code === "setup", "not configured: registration explains setup is needed (no fake success)"]);
  s = await loginAction(initialActionState, fd({ email: "t@example.com", password: "x" }));
  out.push([s?.code === "setup", "not configured: login explains setup is needed"]);
  const sel = await selectTemplateAction({ slug: "heritage" });
  out.push([sel.code === "setup", "not configured: selecting a template explains setup is needed (nothing faked)"]);
  const viewer = await getLibraryViewer();
  out.push([!viewer.signedIn && viewer.plan === "free" && Object.keys(await getTemplatePopularity()).length === 0, "not configured: template library still works for visitors"]);
  for (const [ok, name] of out) console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  console.log(`\n${out.filter(([o]) => o).length} passed, ${out.filter(([o]) => !o).length} failed`);
})();
