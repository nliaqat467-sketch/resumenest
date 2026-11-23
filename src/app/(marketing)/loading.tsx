import { Container } from "@/components/ui/Container";
import { Skeleton } from "@/components/ui/Spinner";

/** Skeleton shown while a marketing page loads (navbar and footer stay visible). */
export default function MarketingLoading() {
  return (
    <div role="status" aria-label="Loading page" className="pb-24 pt-32 sm:pt-40">
      <Container className="flex flex-col items-center">
        <Skeleton className="h-8 w-40 rounded-full" />
        <Skeleton className="mt-6 h-12 w-full max-w-2xl" />
        <Skeleton className="mt-3 h-12 w-3/4 max-w-xl" />
        <Skeleton className="mt-6 h-5 w-full max-w-lg" />
        <div className="mt-12 grid w-full grid-cols-2 gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="aspect-[3/4] w-full rounded-3xl" />
          ))}
        </div>
      </Container>
    </div>
  );
}
