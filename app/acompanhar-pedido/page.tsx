import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  CircleX,
  ClipboardList,
  CookingPot,
  PackageCheck,
  Truck,
} from "lucide-react";
import Link from "next/link";

const orderSteps = [
  { label: "Pendente", icon: ClipboardList },
  { label: "Confirmado", icon: BadgeCheck },
  { label: "Preparando", icon: CookingPot },
  { label: "Pronto", icon: PackageCheck },
  { label: "Em rota de entrega", icon: Truck },
  { label: "Entregue", icon: CheckCircle2 },
  { label: "Cancelado", icon: CircleX },
];

export default function AcompanharPedido() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <Header showCart={false} />

      <main className="flex min-h-0 flex-1 flex-col">
        <div className="scrollbar-gold min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-12 lg:px-10">
            <section className="mx-auto w-full text-center">
              <Link
                href="/"
                className="mb-6 flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Voltar
              </Link>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[rgb(75,40,27)]">
                Saboroso Pudim
              </p>
              <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">
                Acompanhe seu pedido
              </h1>
              <p className="mx-auto mt-3 max-w-lg text-sm text-muted-foreground sm:text-base">
                Informe o código do pedido para acompanhar cada etapa.
              </p>

              <div className="mx-auto mt-7 w-full rounded-2xl border border-border bg-card p-3 shadow-md sm:mt-8 sm:p-4">
                <label
                  htmlFor="order-code"
                  className="mb-2 block text-left text-sm font-medium"
                >
                  Código do pedido
                </label>
                <div className="flex w-full items-center gap-2 rounded-xl border border-input bg-background p-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                  <Input
                    id="order-code"
                    type="text"
                    placeholder="Ex.: SP-123456"
                    className="h-11 border-0 bg-transparent px-3 shadow-none focus-visible:border-0 focus-visible:ring-0"
                  />
                  <Button type="button" className="h-11 shrink-0 px-4 sm:px-6">
                    Verificar
                  </Button>
                </div>
              </div>
            </section>

            <section
              aria-labelledby="order-steps-title"
              className="mx-auto mt-8 w-full rounded-2xl border border-border bg-card p-5 shadow-md sm:mt-10 sm:p-8"
            >
              <h2
                id="order-steps-title"
                className="mb-6 font-heading text-lg font-semibold sm:text-xl"
              >
                Etapas do pedido
              </h2>

              <ol className="space-y-0">
                {orderSteps.map(({ label, icon: Icon }, index) => (
                  <li
                    key={label}
                    className="relative flex min-h-[4.5rem] gap-4 pb-4 last:min-h-0 last:pb-0 sm:gap-5"
                  >
                    {index < orderSteps.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute left-[1.3125rem] top-11 h-[calc(100%-2.75rem)] w-0.5 bg-border sm:left-[1.4375rem]"
                      />
                    )}
                    <span className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-border bg-muted/60 text-muted-foreground sm:size-12">
                      <Icon
                        className="size-5 sm:size-[1.35rem]"
                        aria-hidden="true"
                      />
                    </span>
                    <div className="flex min-h-11 items-center">
                      <span className="font-medium text-muted-foreground">
                        {label}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
