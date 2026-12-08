"use client";

import { ClipboardList, ShoppingBasket } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "./contexts/cartContext";

interface HeaderProps {
  title?: string;
  showCart?: boolean;
  showTrackOrder?: boolean;
}

export default function Header({
  title,
  showCart = !title,
  showTrackOrder = false,
}: HeaderProps) {
  const { itemCount } = useCart();

  const [bouncing, setBouncing] = useState(false);

  useEffect(() => {
    if (itemCount <= 0) return;

    const startTimer = setTimeout(() => setBouncing(true), 0);
    const stopTimer = setTimeout(() => setBouncing(false), 400);

    return () => {
      clearTimeout(startTimer);
      clearTimeout(stopTimer);
    };
  }, [itemCount]);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/70 backdrop-blur-md">
      <div className="relative mx-auto flex h-18 max-w-7xl items-center justify-between px-4 lg:px-10">
        {/* 🔥 LOGO */}
        <Link href="/" className="flex items-center h-full">
          <Image
            src="/logo.webp"
            alt="Saboroso Pudim"
            width={0}
            height={0}
            sizes="100vw"
            className="h-15 w-auto object-contain"
            priority
          />
        </Link>
        {title && (
          <h1 className="pointer-events-none absolute left-1/2 max-w-[calc(100%-10rem)] -translate-x-1/2 truncate text-center font-heading text-base font-bold sm:text-lg md:text-2xl">
            {title}
          </h1>
        )}
        <div className="flex items-center gap-2 sm:gap-3">
          {showTrackOrder && (
            <Link
              href="/acompanhar-pedido"
              aria-label="Acompanhar pedido"
              className="flex items-center gap-1.5 rounded-full border border-[rgb(211,161,80)] bg-white px-2.5 py-2 text-xs font-semibold text-[rgb(75,40,27)] transition-colors hover:bg-[rgb(255,253,250)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(211,161,80)] focus-visible:ring-offset-2 sm:gap-2 sm:px-4 sm:text-sm"
            >
              <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">Acompanhar</span>
              <span className="hidden sm:inline">Acompanhar pedido</span>
            </Link>
          )}
          {showCart && (
            <Link
              href="/cestinha"
              className="relative flex items-center gap-2 rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground transition-all hover:bg-[var(--primary-hover)] shadow-md text-white"
            >
              <ShoppingBasket
                className={`h-4 w-4 ${bouncing ? "animate-cart-bounce" : ""}`}
              />

              <span>Cestinha</span>

              {itemCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[rgb(75,40,27)] text-[10px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
