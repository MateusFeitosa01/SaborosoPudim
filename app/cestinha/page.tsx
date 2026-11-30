"use client";

export const dynamic = 'force-dynamic';

import { useCart } from "@/components/contexts/cartContext";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface CartItem {
  productId: string;
  productName: string;
  size: string;
  price: number;
  quantity: number;
  image?: string;
}

export default function Cart() {
  const { items, updateQuantity, removeItem, total, itemCount } = useCart();
  const router = useRouter();

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container flex flex-col items-center justify-center py-20 text-center">
          
          <ShoppingBag className="h-16 w-16 text-muted-foreground/40" />
          <h2 className="mt-4 font-display text-2xl font-bold text-foreground">
            Sua cestinha está vazia
          </h2>
          <p className="mt-2 text-muted-foreground">
            Adicione pudins deliciosos ao seu pedido!
          </p>

          <Link href="/" className="mt-6">
            <Button>Ver Menu</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <Header />

      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="shrink-0 bg-background px-5 py-4 text-center font-heading text-3xl font-bold md:text-4xl">
          Sua Cestinha
        </h1>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-7xl px-4 py-4 lg:px-10">
            <div className="space-y-4">
              <AnimatePresence>
                {items.map((item: CartItem) => (
                  <motion.div
                    key={`${item.productId}-${item.size}`}
                    layout="position"
                    initial={{ opacity: 0, y: 20, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: -50, scale: 0.95 }}
                    transition={{ duration: 0.25 }}
                    className="flex gap-4 rounded-xl border border-border bg-card p-4 shadow-md"
                  >
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#FFF5E6]">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.productName}
                          fill
                          unoptimized
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                          Sem imagem
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <h3 className="font-display font-semibold text-foreground">
                          {item.productName}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {item.size}
                        </p>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              if (item.quantity > 1) {
                                updateQuantity(
                                  item.productId,
                                  item.size,
                                  item.quantity - 1,
                                );
                              } else {
                                removeItem(item.productId, item.size);
                              }
                            }}
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-colors hover:bg-muted"
                          >
                            <Minus className="h-3 w-3" />
                          </button>

                          <span className="w-6 text-center text-sm font-semibold text-foreground">
                            {item.quantity}
                          </span>

                          <button
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.size,
                                item.quantity + 1,
                              )
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-colors hover:bg-muted"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-display font-bold text-foreground">
                            R$ {(item.price * item.quantity).toFixed(2)}
                          </span>

                          <button
                            onClick={() =>
                              removeItem(item.productId, item.size)
                            }
                            className="text-destructive transition-colors hover:text-destructive/80"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <motion.div
          layout="position"
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
          className="relative z-30 w-full shrink-0 border-t border-border bg-background py-4 shadow-[0_-8px_24px_rgba(0,0,0,0.08)]"
        >
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-5 md:flex-row md:items-center md:justify-between md:px-4 lg:px-10">
            <div className="flex items-center justify-between md:flex-col md:items-start md:gap-1">
              <span className="text-lg font-semibold text-foreground">
                Total ({itemCount} itens)
              </span>
              <span className="font-display text-2xl font-bold text-foreground">
                R$ {total.toFixed(2)}
              </span>
            </div>

            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <Button
                onClick={() => router.push("/checkout")}
                className="w-full md:w-auto"
              >
                Finalizar Pedido
              </Button>

              <Link href="/" className="w-full md:w-auto">
                <Button variant="outline" className="w-full md:w-auto">
                  Adicionar mais itens
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
