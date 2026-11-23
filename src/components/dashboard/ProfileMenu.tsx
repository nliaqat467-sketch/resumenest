"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, CircleHelp, CreditCard, LogOut, Settings, UserRound } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { logoutAction } from "@/app/(auth)/actions";
import { PlanBadge, UserAvatar } from "@/components/dashboard/UserAvatar";
import type { DashboardUser } from "@/types/dashboard";

const items = [
  { label: "My Profile", href: "/dashboard/profile", icon: UserRound },
  { label: "Account Settings", href: "/dashboard/settings", icon: Settings },
  { label: "Billing & Plan", href: "/dashboard/billing", icon: CreditCard },
  { label: "Help Center", href: "/dashboard/help", icon: CircleHelp },
];

/** Avatar button + dropdown. Closes on outside click, Escape and navigation. */
export function ProfileMenu({ user }: { user: DashboardUser }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Open profile menu"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-full p-1 pr-2 transition hover:bg-ink/5"
      >
        <UserAvatar name={user.fullName} src={user.avatarUrl} className="size-9 text-sm" />
        <span className="hidden max-w-32 truncate text-sm font-semibold text-ink sm:inline">{user.firstName}</span>
        <ChevronDown className={`size-4 text-ink-soft transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            id={menuId}
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-full z-50 mt-2 w-72 origin-top-right rounded-3xl bg-white p-2 shadow-lift ring-1 ring-ink/8"
          >
            <div className="flex items-center gap-3 rounded-2xl bg-mist/70 p-3">
              <UserAvatar name={user.fullName} src={user.avatarUrl} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{user.fullName}</p>
                <p className="truncate text-xs text-ink-soft">{user.email}</p>
              </div>
              <PlanBadge plan={user.plan} />
            </div>
            <div className="my-1.5">
              {items.map(({ label, href, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-ink transition hover:bg-mist"
                >
                  <Icon className="size-4 text-ink-soft" aria-hidden="true" />
                  {label}
                </Link>
              ))}
            </div>
            <form action={logoutAction} className="border-t border-ink/5 pt-1.5">
              <button type="submit" role="menuitem" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-danger transition hover:bg-red-50">
                <LogOut className="size-4" aria-hidden="true" />
                Log out
              </button>
            </form>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
