"use client";

import { getCachedProducts, getProducts } from "@/lib/services/products";
import { useEffect, useRef, useState } from "react";
import ProductCard, { Product } from "./productCard";

export default function ProductsGrid() {
  const [cachedProducts] = useState(() => getCachedProducts());
  const [products, setProducts] = useState<Product[]>(cachedProducts ?? []);
  const [loading, setLoading] = useState(cachedProducts === null);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const requestInFlight = useRef(false);
  const retryLock = useRef(false);

  useEffect(() => {
    async function loadProducts() {
      if (requestInFlight.current) return;
      requestInFlight.current = true;

      try {
        setProducts((await getProducts()) || []);
      } catch (requestError) {
        if (process.env.NODE_ENV !== "production") {
          console.error("Erro ao carregar produtos:", requestError);
        }
        setError("Desculpe, não conseguimos carregar o cardápio agora. Tente novamente em instantes.");
      } finally {
        requestInFlight.current = false;
        retryLock.current = false;
        setLoading(false);
      }
    }
    void loadProducts();
  }, [retryCount]);

  function handleRetry() {
    if (retryLock.current || requestInFlight.current) return;

    retryLock.current = true;
    setLoading(true);
    setError(null);
    setRetryCount((count) => count + 1);
  }

  const weekly = products.filter((product) => product.is_weekly);
  const bestSellers = products
    .filter((product) => product.is_best_seller && !product.is_weekly)
    .sort(
      (a, b) =>
        (b.weekly_order_count ?? 0) - (a.weekly_order_count ?? 0),
    )
    .slice(0, 3);
  const regular = products.filter((product) => !product.is_weekly && !product.is_best_seller);

  return (
    <main className="pb-16">
      {loading ? (
        <div className="mx-auto max-w-7xl px-4 py-20 text-center text-muted-foreground lg:px-10">Carregando cardápio...</div>
      ) : error ? (
        <div className="mx-auto max-w-7xl px-4 py-20 text-center lg:px-10" role="alert">
          <p className="text-muted-foreground">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            disabled={loading}
            className="mt-4 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
          >
            Tentar novamente
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="mx-auto max-w-7xl px-4 py-20 text-center text-muted-foreground lg:px-10">Nenhum produto encontrado.</div>
      ) : (
        <>
          {weekly.length > 0 && (
            <section id="da-semana" className="scroll-mt-24 bg-gradient-to-b from-primary/10 via-primary/5 to-transparent py-10 md:py-14">
              <div className="mx-auto max-w-7xl px-4 lg:px-10">
                <div className="mb-8 text-center">
                  <span className="mb-2 inline-flex rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">Especial da semana</span>
                  <h2 className="font-heading text-2xl font-bold md:text-4xl">Pudim da Semana</h2>
                  <p className="mt-1 text-sm text-muted-foreground md:text-base">Sabores especiais disponíveis por tempo limitado.</p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {weekly.map((product) => <ProductCard key={product.id} product={product} featured badge="Pudim da Semana" />)}
                </div>
              </div>
            </section>
          )}

          {bestSellers.length > 0 && (
            <section className="border-y border-primary/10 bg-white/50 py-10 md:py-14">
              <div className="mx-auto max-w-7xl px-4 lg:px-10">
                <div className="mb-8 text-center">
                  <span className="mb-2 inline-flex rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">Ranking da semana</span>
                  <h2 className="mt-2 font-heading text-3xl font-bold md:text-4xl">Mais Pedidos</h2>
                  <p className="mt-2 text-muted-foreground">Os pudins que conquistaram o paladar dos nossos clientes.</p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {bestSellers.map((product) => <ProductCard key={product.id} product={product} badge={`Mais pedido · ${product.weekly_order_count ?? 0}`} />)}
                </div>
              </div>
            </section>
          )}

          <section id="cardapio" className="scroll-mt-24 py-12 md:py-16">
            <div className="mx-auto max-w-7xl px-4 lg:px-10">
              <div className="mb-8 text-center">
                <span className="text-sm font-bold uppercase tracking-[0.2em] text-primary">Nosso cardápio</span>
                <h2 className="mt-2 font-heading text-3xl font-bold md:text-4xl">Escolha seu pudim</h2>
                <p className="mt-2 text-muted-foreground">Feito com carinho e pronto para adoçar o seu dia.</p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {regular.map((product) => <ProductCard key={product.id} product={product} />)}
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
