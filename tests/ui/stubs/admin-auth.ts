// Browser stand-in for src/lib/admin/auth.ts. The real role checks run on the server and in the database
// (tested in servertest and supabase/tests). Here ?as=super_admin|admin|support|free picks who is "signed in".
import { hasRole, type AdminRole, type AdminUser } from "@/types/admin";
const g = globalThis as unknown as { __ADMIN_ROLE?: AdminRole | null };
const current = (): AdminUser | null => (g.__ADMIN_ROLE ? { id: "admin-1", email: "owner@example.com", name: "Site Owner", role: g.__ADMIN_ROLE } : null);
export const getAdmin = async () => current();
export class AdminRedirect extends Error {}
export async function requireAdmin(min: AdminRole = "support"): Promise<AdminUser> {
  const admin = current();
  if (!admin || !hasRole(admin.role, min)) throw new AdminRedirect("/admin/login?error=not_admin");
  return admin;
}
export async function assertAdmin(min: AdminRole = "support") {
  const admin = current();
  return admin && hasRole(admin.role, min) ? admin : null;
}
