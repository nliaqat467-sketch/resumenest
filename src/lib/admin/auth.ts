import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAccountStatus, getAuthUser } from "@/lib/data/dashboard";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasRole, type AdminRole, type AdminUser } from "@/types/admin";

/**
 * Admin access. The role comes from the database (public.user_roles, read through
 * public.admin_role()) on every request — never from the browser, a cookie or user metadata.
 */
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  const user = await getAuthUser();
  if (!user) return null;
  if ((await getAccountStatus(user.id)) === "suspended") return null;
  const supabase = await createSupabaseServerClient();
  const { data: role } = await supabase.rpc("admin_role");
  if (role !== "support" && role !== "admin" && role !== "super_admin") return null;
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  return { id: user.id, email: user.email ?? "", name: profile?.full_name || user.email || "Admin", role };
});

/** For admin pages: visitors go to the admin login; signed-in non-admins get a 404-style refusal. */
export async function requireAdmin(min: AdminRole = "support", next = "/admin"): Promise<AdminUser> {
  const user = await getAuthUser();
  if (!user) redirect(`/admin/login?next=${encodeURIComponent(next)}`);
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login?error=not_admin");
  if (!hasRole(admin.role, min)) redirect("/admin?error=forbidden");
  return admin;
}

/** For admin server actions and API routes: returns the admin or null (never redirects). */
export async function assertAdmin(min: AdminRole = "support"): Promise<AdminUser | null> {
  const admin = await getAdmin();
  return admin && hasRole(admin.role, min) ? admin : null;
}
