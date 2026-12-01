import Header from "@/components/Header";
import Hero from "@/components/hero";
import ProductsGrid from "@/components/productGrid";

export default function Principal() {
  return (
    <section className="">
      <Header showTrackOrder />
      <Hero />
      <ProductsGrid />
      
      <footer className="border-t border-border py-6 text-center text-sm text-muted-foreground">
        <div className="mx-auto max-w-7xl px-4 lg:px-10">
          © 2026 Saboroso Pudim — Transformando momentos em sabores
          inesquecíveis
        </div>
        
      </footer>
    </section>
  );
}
