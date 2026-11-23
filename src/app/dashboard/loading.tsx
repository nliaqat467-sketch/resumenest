import { Skeleton } from "@/components/ui/Spinner";

export default function DashboardLoading() {
  return (
    <div role="status" aria-label="Loading dashboard" className="mx-auto max-w-7xl space-y-6">
      <Skeleton className="h-48 w-full rounded-4xl" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-36 rounded-3xl" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-4xl" />
    </div>
  );
}
