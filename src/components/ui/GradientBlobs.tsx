import { cn } from "@/lib/utils";

interface GradientBlobsProps {
  tone?: "light" | "dark";
  grid?: boolean;
  className?: string;
}

/** Decorative colorful background. Place inside a `relative isolate overflow-hidden` section. */
export function GradientBlobs({ tone = "light", grid = true, className }: GradientBlobsProps) {
  const dark = tone === "dark";
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 -z-10", className)}>
      <div className={cn("absolute inset-0", dark ? "bg-mesh-dark" : "bg-mesh-light")} />
      {grid ? (
        <div
          className={cn(
            "absolute inset-0 mask-[radial-gradient(ellipse_at_center,black,transparent_72%)]",
            dark ? "bg-grid-dark" : "bg-grid",
          )}
        />
      ) : null}
    </div>
  );
}
