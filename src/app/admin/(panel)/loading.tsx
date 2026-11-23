export default function AdminLoading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-6">
      <div className="h-9 w-56 animate-pulse rounded-xl bg-white/8" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-3xl bg-white/[0.05]" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-3xl bg-white/[0.05]" />
    </div>
  );
}
