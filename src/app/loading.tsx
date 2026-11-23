import { Logo } from "@/components/ui/Logo";

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6" role="status" aria-label="Loading">
      <div className="animate-pulse">
        <Logo showName={false} size={56} />
      </div>
      <div className="h-1.5 w-40 overflow-hidden rounded-full bg-brand-purple/10">
        <div className="h-full w-1/2 animate-shimmer rounded-full bg-brand-gradient" />
      </div>
    </div>
  );
}
