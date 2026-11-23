import Link from "next/link";
import { cn } from "@/lib/utils";

/** 7 / 30 / 90 / 365-day switch (plain links, works without JavaScript). */
export function RangePicker({ basePath, days, options = [7, 30, 90, 365] }: { basePath: string; days: number; options?: number[] }) {
  return (
    <div role="group" aria-label="Time range" className="inline-flex rounded-xl bg-white/5 p-1">
      {options.map((d) => (
        <Link
          key={d}
          href={`${basePath}?days=${d}`}
          aria-current={d === days ? "true" : undefined}
          className={cn("flex min-h-9 items-center rounded-lg px-3 text-sm font-semibold transition", d === days ? "bg-violet-500 text-white" : "text-white/60 hover:text-white")}
        >
          {d === 365 ? "1 year" : `${d} days`}
        </Link>
      ))}
    </div>
  );
}
