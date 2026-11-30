import { Skeleton } from "@/components/ui/skeleton";

function ProductCardSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-3xl border border-border bg-card shadow-md"
      aria-hidden="true"
    >
      <Skeleton className="aspect-square rounded-none bg-[#FFF5E6]" />

      <div className="p-4 md:p-5">
        <Skeleton className="h-6 w-3/5" />
        <Skeleton className="mt-2 h-4 w-full" />
        <Skeleton className="mt-1 h-4 w-4/5" />

        <div className="mt-3 flex flex-wrap gap-2">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-10 w-32 rounded-full" />
        </div>
      </div>
    </div>
  );
}

function ProductCardsSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

export default function ProductGridSkeleton() {
  return (
    <div role="status" aria-label="Carregando cardápio">
      <section id="cardapio" className="scroll-mt-24 py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 lg:px-10">
          <div className="mb-8 flex flex-col items-center">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="mt-2 h-10 w-72 max-w-full" />
            <Skeleton className="mt-2 h-5 w-80 max-w-full" />
          </div>
          <ProductCardsSkeleton />
        </div>
      </section>
    </div>
  );
}
