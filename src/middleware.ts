import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { updateSession } from "@/lib/supabase/middleware";

/** Pages that need a signed-in user. */
const PROTECTED_PREFIXES = ["/dashboard", "/onboarding", "/editor", "/checkout", "/billing", "/invoices"];
/** Admin panel: signed-in admins only (the role is checked again in every admin page and action). */
const ADMIN_PREFIX = "/admin";
/** Still reachable during maintenance. */
const MAINTENANCE_OPEN = ["/admin", "/login", "/auth", "/api", "/maintenance"];

/** Maintenance flag (Admin → Settings), cached briefly so it costs at most one query every 15 s per server. */
let maintenanceCache: { at: number; on: boolean } | null = null;
async function maintenanceOn(supabase: Awaited<ReturnType<typeof updateSession>>["supabase"]) {
  if (maintenanceCache && Date.now() - maintenanceCache.at < 15_000) return maintenanceCache.on;
  const { data } = await supabase.from("platform_settings").select("maintenance_mode").eq("id", 1).maybeSingle();
  maintenanceCache = { at: Date.now(), on: Boolean((data as { maintenance_mode?: boolean } | null)?.maintenance_mode) };
  return maintenanceCache.on;
}
/** Pages a signed-in user doesn't need (they go to the dashboard instead). */
const GUEST_ONLY = ["/login", "/register", "/forgot-password"];

const matches = (path: string, prefixes: string[]) => prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

function redirectTo(request: NextRequest, pathname: string, params: Record<string, string> = {}) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return NextResponse.redirect(url);
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isProtected = matches(path, PROTECTED_PREFIXES);

  // Without Supabase there is no way to sign in: private pages stay closed.
  if (!isSupabaseConfigured) {
    return isProtected ? redirectTo(request, "/login", { reason: "setup" }) : NextResponse.next();
  }

  const { response, user, supabase } = await updateSession(request);
  const isAdminPath = matches(path, [ADMIN_PREFIX]);

  if (isAdminPath && path !== "/admin/login" && !user) {
    return redirectTo(request, "/admin/login", { next: path });
  }

  if (!matches(path, MAINTENANCE_OPEN) && (await maintenanceOn(supabase))) {
    const { data: isAdmin } = user ? await supabase.rpc("is_admin", { p_min: "support" }) : { data: false };
    if (!isAdmin) {
      const url = request.nextUrl.clone();
      url.pathname = "/maintenance";
      url.search = "";
      return NextResponse.rewrite(url, { status: 503, headers: { "Retry-After": "600" } });
    }
  }

  if (!user && isProtected) {
    return redirectTo(request, "/login", { next: path + request.nextUrl.search });
  }
  if (user && matches(path, GUEST_ONLY)) {
    return redirectTo(request, "/dashboard");
  }
  return response();
}

export const config = {
  // Run on pages only, not on static files or images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)$).*)"],
};
