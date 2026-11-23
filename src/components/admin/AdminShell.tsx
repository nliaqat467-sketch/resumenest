"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Bot,
  CreditCard,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { adminLogoutAction } from "@/app/admin/actions";
import { brand } from "@/config/brand";
import { cn } from "@/lib/utils";
import { hasRole, roleLabels, type AdminRole, type AdminUser } from "@/types/admin";

export const adminNav: { label: string; href: string; icon: typeof Users; min: AdminRole }[] = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard, min: "support" },
  { label: "Users", href: "/admin/users", icon: Users, min: "support" },
  { label: "Subscriptions", href: "/admin/subscriptions", icon: CreditCard, min: "support" },
  { label: "AI Usage", href: "/admin/ai", icon: Bot, min: "support" },
  { label: "Templates", href: "/admin/templates", icon: LayoutTemplate, min: "support" },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3, min: "support" },
  { label: "Settings", href: "/admin/settings", icon: Settings, min: "support" },
  { label: "Activity Logs", href: "/admin/logs", icon: ScrollText, min: "support" },
];

function Nav({ admin, onNavigate }: { admin: AdminUser; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="space-y-1">
      {adminNav
        .filter((item) => hasRole(admin.role, item.min))
        .map((item) => {
          const active = item.href === "/admin" ? pathname === "/admin" : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition",
                active ? "bg-linear-to-r from-violet-500/25 to-fuchsia-500/10 text-white ring-1 ring-violet-400/30" : "text-white/60 hover:bg-white/5 hover:text-white",
              )}
            >
              <item.icon className={cn("size-5", active ? "text-violet-300" : "")} aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
    </nav>
  );
}

function Account({ admin }: { admin: AdminUser }) {
  return (
    <div className="space-y-2 border-t border-white/8 pt-4">
      <div className="flex items-center gap-3 px-1">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-violet-500 to-fuchsia-500 text-sm font-bold text-white">
          {admin.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{admin.name}</p>
          <p className="flex items-center gap-1 text-xs text-violet-300">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            {roleLabels[admin.role]}
          </p>
        </div>
      </div>
      <Link href="/dashboard" className="flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm text-white/60 hover:bg-white/5 hover:text-white">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to the app
      </Link>
      <form action={adminLogoutAction}>
        <button type="submit" className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-sm text-white/60 hover:bg-white/5 hover:text-white">
          <LogOut className="size-4" aria-hidden="true" />
          Log out
        </button>
      </form>
    </div>
  );
}

export function AdminShell({ admin, children }: { admin: AdminUser; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const logo = (
    <Link href="/admin" className="flex items-center gap-2.5 px-1">
      <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-violet-500 via-fuchsia-500 to-pink-500 text-white shadow-[0_0_30px_-6px_rgba(217,70,239,0.8)]">
        <ShieldCheck className="size-5" aria-hidden="true" />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-bold text-white">{brand.shortName}</span>
        <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-violet-300">Admin</span>
      </span>
    </Link>
  );

  return (
    <div className="admin-theme min-h-screen bg-[#0b0618] text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-40 -top-40 size-[30rem] rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="absolute -right-40 top-1/3 size-[28rem] rounded-full bg-fuchsia-600/10 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 size-[24rem] rounded-full bg-sky-600/10 blur-[120px]" />
      </div>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-6 border-r border-white/8 bg-[#0d0820]/80 p-4 backdrop-blur-xl lg:flex">
        {logo}
        <div className="flex-1 overflow-y-auto">
          <Nav admin={admin} />
        </div>
        <Account admin={admin} />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/8 bg-[#0d0820]/85 px-3 backdrop-blur-xl lg:hidden">
        {logo}
        <button type="button" onClick={() => setOpen(true)} aria-label="Open admin menu" aria-expanded={open} className="flex size-11 items-center justify-center rounded-xl text-white hover:bg-white/5">
          <Menu className="size-6" aria-hidden="true" />
        </button>
      </header>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col gap-6 overflow-y-auto border-l border-white/10 bg-[#0d0820] p-4">
            <div className="flex items-center justify-between">
              {logo}
              <button type="button" onClick={() => setOpen(false)} aria-label="Close admin menu" className="flex size-11 items-center justify-center rounded-xl text-white hover:bg-white/5">
                <X className="size-6" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1">
              <Nav admin={admin} onNavigate={() => setOpen(false)} />
            </div>
            <Account admin={admin} />
          </div>
        </div>
      ) : null}

      <main className="relative z-10 px-3 py-6 sm:px-6 lg:ml-64 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  );
}
