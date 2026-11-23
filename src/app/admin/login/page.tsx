import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { brand } from "@/config/brand";
import { getAdmin } from "@/lib/admin/auth";
import { getAuthUser } from "@/lib/data/dashboard";
import { safeNextPath } from "@/lib/validation";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

type Search = Promise<{ next?: string; error?: string }>;

export default async function AdminLoginPage({ searchParams }: { searchParams: Search }) {
  const { next, error } = await searchParams;
  const target = safeNextPath(next, "/admin");
  if (await getAdmin()) redirect(target.startsWith("/admin") ? target : "/admin");
  const signedInNonAdmin = !error && (await getAuthUser());
  const notice =
    error === "not_admin" || signedInNonAdmin ? "You're signed in with an account that doesn't have admin access. Sign in with an admin account." : undefined;
  return (
    <div className="admin-theme relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b0618] px-4 py-12 text-white">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -left-32 -top-32 size-[28rem] rounded-full bg-violet-600/25 blur-[120px]" />
        <div className="absolute -bottom-32 -right-32 size-[28rem] rounded-full bg-fuchsia-600/20 blur-[120px]" />
      </div>
      <div className="relative w-full max-w-sm rounded-3xl border border-white/10 bg-white/[0.05] p-6 shadow-2xl backdrop-blur-xl sm:p-8">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-violet-500 via-fuchsia-500 to-pink-500 shadow-[0_0_40px_-8px_rgba(217,70,239,0.9)]">
          <ShieldCheck className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-center font-display text-2xl font-bold">{brand.name} Admin</h1>
        <p className="mb-6 mt-1 text-center text-sm text-white/55">Platform owner and team access</p>
        <AdminLoginForm next={target} notice={notice} />
      </div>
    </div>
  );
}
