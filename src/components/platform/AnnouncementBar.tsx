"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Info, PartyPopper, TriangleAlert, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { PlatformSettings } from "@/types/platform";

const tones = {
  info: { icon: Info, className: "bg-ink text-white" },
  success: { icon: PartyPopper, className: "bg-emerald-600 text-white" },
  warning: { icon: TriangleAlert, className: "bg-amber-400 text-amber-950" },
} as const;

/** Site-wide notice set in Admin → Settings: a floating banner (doesn't push the layout). Dismissable per message. Hidden in the admin panel and editor. */
export function AnnouncementBar({ settings }: { settings: Pick<PlatformSettings, "announcement_active" | "announcement_text" | "announcement_tone" | "announcement_link"> }) {
  const pathname = usePathname();
  const key = `cs-announcement:${settings.announcement_text}`;
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    try {
      setHidden(window.localStorage.getItem(key) === "1");
    } catch {
      setHidden(false);
    }
  }, [key]);

  if (!settings.announcement_active || !settings.announcement_text.trim() || hidden) return null;
  if (pathname.startsWith("/admin") || pathname.startsWith("/editor") || pathname.startsWith("/builder")) return null;
  const tone = tones[settings.announcement_tone] ?? tones.info;
  const link = settings.announcement_link.trim();
  const safeLink = link.startsWith("/") || link.startsWith("https://") ? link : "";
  return (
    <div
      role="region"
      aria-label="Announcement"
      className={cn(
        "fixed inset-x-3 bottom-24 z-[55] mx-auto flex max-w-xl items-center gap-2 rounded-2xl py-2.5 pl-4 pr-11 text-sm font-medium shadow-lift lg:bottom-5",
        tone.className,
      )}
    >
      <tone.icon className="size-4 shrink-0" aria-hidden="true" />
      {safeLink ? (
        <Link href={safeLink} className="underline-offset-2 hover:underline">
          {settings.announcement_text}
        </Link>
      ) : (
        <span>{settings.announcement_text}</span>
      )}
      <button
        type="button"
        aria-label="Dismiss announcement"
        onClick={() => {
          setHidden(true);
          try {
            window.localStorage.setItem(key, "1");
          } catch {
            // ignore
          }
        }}
        className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full opacity-80 hover:opacity-100"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
