"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import { adminPrimary } from "@/components/admin/ui";

/** Admin data couldn't load (database error or missing permission). */
export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
        <TriangleAlert className="size-7" aria-hidden="true" />
      </span>
      <h1 className="mt-5 font-display text-2xl font-bold text-white">This page couldn&apos;t load</h1>
      <p className="mt-2 max-w-md text-sm text-white/60">Check that the latest database migrations are applied, then try again.</p>
      <button type="button" onClick={reset} className={`${adminPrimary} mt-6`}>
        <RefreshCw className="size-4" aria-hidden="true" />
        Try Again
      </button>
    </div>
  );
}
