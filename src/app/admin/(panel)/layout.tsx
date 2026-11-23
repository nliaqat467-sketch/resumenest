import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Every admin page: the role is checked on the server here (and again in each page, action and database function). */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin("support");
  return <AdminShell admin={admin}>{children}</AdminShell>;
}
