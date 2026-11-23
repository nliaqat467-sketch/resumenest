import { Skeleton } from "@/components/ui/Spinner";

export default function EditorLoading() {
  return (
    <div role="status" aria-label="Opening your CV" className="min-h-screen bg-mist/60">
      <div className="flex h-16 items-center gap-3 border-b border-ink/5 bg-white px-4">
        <Skeleton className="size-10 rounded-full" />
        <Skeleton className="h-5 w-40" />
        <Skeleton className="ml-auto h-11 w-28 rounded-full" />
      </div>
      <div className="mx-auto grid max-w-6xl gap-6 p-4 lg:grid-cols-[27rem_1fr]">
        <Skeleton className="h-96 w-full rounded-3xl" />
        <Skeleton className="aspect-[210/297] w-full max-w-xl rounded-lg" />
      </div>
    </div>
  );
}
