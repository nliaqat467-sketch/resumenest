import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Spinner";

export default function TemplateDetailLoading() {
  return (
    <Container className="pb-16 pt-28 sm:pt-32">
      <div role="status" aria-label="Loading template" className="grid gap-8 lg:grid-cols-[1fr_24rem]">
        <Skeleton className="aspect-[210/297] w-full rounded-4xl" />
        <div className="space-y-4">
          <Skeleton className="h-6 w-32 rounded-full" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-64 w-full rounded-4xl" />
        </div>
      </div>
    </Container>
  );
}
