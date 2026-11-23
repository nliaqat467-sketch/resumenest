"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { FilePlus2, FileText, LayoutDashboard, LayoutTemplate, LogOut, Menu, Sparkles, X, ShieldCheck } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { logoutAction } from "@/app/(auth)/actions";
import { ProfileMenu } from "@/components/dashboard/ProfileMenu";
import { PlanBadge, UserAvatar } from "@/components/dashboard/UserAvatar";
import { Logo } from "@/components/ui/Logo";
import { dashboardNav, type DashboardNavItem } from "@/config/dashboard-nav";
import { cn } from "@/lib/utils";
import type { DashboardUser } from "@/types/dashboard";

function useIsActive() {
  const pathname = usePathname();
  const view = useSearchParams().get("view");
  return (item: DashboardNavItem) => {
    const [path, query] = item.href.split("?");
    if (query) return pathname === path && `view=${view}` === query;
    if (item.exact) return pathname === path && !view;
    return pathname === path || pathname.startsWith(`${path}/`);
  };
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const isActive = useIsActive();
  return (
    <nav aria-label="Dashboard" className="space-y-6">
      {dashboardNav.map((group) => (
        <div key={group.title}>
          <p className="type-eyebrow mb-2 px-3 text-ink-soft/70">{group.title}</p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm font-medium transition",
                      active ? "bg-brand-purple/10 text-brand-purple" : "text-ink-soft hover:bg-ink/5 hover:text-ink",
                    )}
                  >
                    {active ? <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-gradient" aria-hidden="true" /> : null}
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    <span className="flex-1">{item.label}</span>
                    {item.soon ? <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[0.6rem] font-bold uppercase text-ink-soft">Soon</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ user, compact = false }: { user: DashboardUser; compact?: boolean }) {
  return (
    <div className="space-y-3">
      {user.isAdmin ? (
        <Link href="/admin" className="flex min-h-11 items-center gap-2 rounded-2xl bg-ink px-3.5 text-sm font-semibold text-white hover:bg-ink/90">
          <ShieldCheck className="size-4 text-brand-pink-light" aria-hidden="true" />
          Admin Panel
        </Link>
      ) : null}
      {user.plan === "free" && !compact ? (
        <div className="relative overflow-hidden rounded-3xl bg-aurora p-4 text-white [@media(max-height:940px)]:hidden">
          <Sparkles className="size-5 text-brand-pink-light" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold">Unlock every template</p>
          <p className="mt-0.5 text-xs text-white/65">Premium templates, AI tools and unlimited CVs.</p>
          <Link href="/checkout?plan=premium" className="mt-3 inline-flex min-h-9 items-center rounded-full bg-white px-3.5 text-xs font-semibold text-brand-purple">
            Upgrade
          </Link>
        </div>
      ) : null}
      <div className="flex items-center gap-3 rounded-2xl bg-mist/70 p-2.5">
        <Link href="/dashboard/profile" className="flex min-w-0 flex-1 items-center gap-3 rounded-xl">
          <UserAvatar name={user.fullName} src={user.avatarUrl} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-ink">{user.fullName}</span>
            <PlanBadge plan={user.plan} className="mt-0.5" />
          </span>
        </Link>
        <form action={logoutAction}>
          <button type="submit" aria-label="Log out" title="Log out" className="flex size-10 items-center justify-center rounded-xl text-ink-soft transition hover:bg-red-50 hover:text-danger">
            <LogOut className="size-5" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}

const bottomTabs = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard, exact: true },
  { label: "My CVs", href: "/dashboard/resumes", icon: FileText },
  { label: "Create", href: "/dashboard/resumes?new=1", icon: FilePlus2, primary: true },
  { label: "Templates", href: "/dashboard/templates", icon: LayoutTemplate },
];

/** Private app frame: sidebar (desktop), drawer + bottom tabs (mobile), top bar with profile menu. */
export function DashboardShell({ user, children }: { user: DashboardUser; children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();

  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    if (!drawer) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawer]);

  return (
    <div className="min-h-screen bg-[#f8f7fd]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-ink/5 bg-white lg:flex">
        <div className="px-6 pb-4 pt-6">
          <Link href="/" aria-label="Go to homepage" className="rounded-lg">
            <Logo size={36} />
          </Link>
        </div>
        <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-4">
          <NavList />
        </div>
        <div className="border-t border-ink/5 p-4">
          <SidebarFooter user={user} />
        </div>
      </aside>

      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-ink/5 bg-white/85 backdrop-blur-xl lg:ml-72">
        <div className="flex h-16 items-center gap-2 px-3 sm:px-6 lg:px-10">
          <button
            type="button"
            onClick={() => setDrawer(true)}
            aria-label="Open navigation"
            aria-expanded={drawer}
            aria-controls="dashboard-drawer"
            className="flex size-11 items-center justify-center rounded-xl text-ink hover:bg-ink/5 lg:hidden"
          >
            <Menu className="size-6" aria-hidden="true" />
          </button>
          <Link href="/dashboard" aria-label="Dashboard home" className="rounded-lg lg:hidden">
            <Logo size={32} showName={false} />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/dashboard/resumes?new=1"
              className="hidden h-10 items-center gap-2 rounded-full bg-brand-gradient px-4 text-sm font-semibold text-white shadow-glow transition hover:-translate-y-0.5 sm:inline-flex"
            >
              <FilePlus2 className="size-4" aria-hidden="true" />
              New CV
            </Link>
            <ProfileMenu user={user} />
          </div>
        </div>
      </header>

      <main id="main" className="px-4 pb-28 pt-6 sm:px-6 lg:ml-72 lg:px-10 lg:pb-12 lg:pt-8">
        {children}
      </main>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawer ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.button
              type="button"
              aria-label="Close navigation"
              tabIndex={-1}
              onClick={() => setDrawer(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-night/50 backdrop-blur-sm"
            />
            <motion.aside
              id="dashboard-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
              className="absolute inset-y-0 left-0 flex w-[86%] max-w-80 flex-col bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between px-5 pb-3 pt-5">
                <Logo size={34} />
                <button type="button" onClick={() => setDrawer(false)} aria-label="Close navigation" className="flex size-11 items-center justify-center rounded-xl text-ink hover:bg-ink/5">
                  <X className="size-6" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-3 pb-4">
                <NavList onNavigate={() => setDrawer(false)} />
              </div>
              <div className="border-t border-ink/5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <SidebarFooter user={user} compact />
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Mobile bottom tabs */}
      <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-ink/5 bg-white/95 px-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur lg:hidden">
        {bottomTabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.label}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[0.68rem] font-semibold", active ? "text-brand-purple" : "text-ink-soft")}
            >
              {tab.primary ? (
                <span className="-mt-5 flex size-12 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-glow">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
              ) : (
                <Icon className="size-5" aria-hidden="true" />
              )}
              {tab.label}
            </Link>
          );
        })}
        <button type="button" onClick={() => setDrawer(true)} className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[0.68rem] font-semibold text-ink-soft">
          <Menu className="size-5" aria-hidden="true" />
          More
        </button>
      </nav>
    </div>
  );
}
