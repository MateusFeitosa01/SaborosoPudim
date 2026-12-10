"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Crown, Plus, Sparkles } from "lucide-react";
import { useCart } from "./contexts/cartContext";
import { motion } from "framer-motion";
import Image from "next/image";
import type { Product } from "@/lib/services/products";

export type { Product } from "@/lib/services/products";

export default function ProductCard({
  product,
  bestSeller = false,
  weekly = false,
}: {
  product: Product;
  bestSeller?: boolean;
  weekly?: boolean;
}) {
  const [selectedSize, setSelectedSize] = useState(0);
  const [added, setAdded] = useState(false);
  const [imageStatus, setImageStatus] = useState<
    "loading" | "loaded" | "error"
  >("loading");
  const addLock = useRef(false);
  const addedTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  const { addItem } = useCart();

  useEffect(() => {
    const image = imageRef.current;

    if (image?.complete) {
      queueMicrotask(() => {
        setImageStatus(image.naturalWidth > 0 ? "loaded" : "error");
      });
    }

    return () => {
      if (addedTimeout.current) clearTimeout(addedTimeout.current);
    };
  }, []);

  async function handleImageLoad(image: HTMLImageElement) {
    try {
      await image.decode();
      setImageStatus("loaded");
    } catch {
      setImageStatus("error");
    }
  }

  function handleAdd() {
    if (addLock.current) return;

    const selected = product.sizes[selectedSize];

    if (!selected) return;

    addLock.current = true;
    addItem({
      productId: product.id,
      productName: product.name,
      size: selected.label,
      sizeId: selected.id,
      price: selected.price,
      image: product.image,
    });

    setAdded(true);

    addedTimeout.current = setTimeout(() => {
      setAdded(false);
      addLock.current = false;
    }, 1500);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.4 }}
      className="group relative overflow-hidden rounded-3xl border border-border bg-card shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      {(bestSeller || weekly) && (
        <div
          className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-primary/60 px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-[0_4px_15px_rgba(0,0,0,0.15),inset_0_1px_2px_rgba(255,255,255,0.4)] backdrop-blur-xl backdrop-saturate-150"
          role="img"
          aria-label={
            bestSeller && weekly
              ? "Mais pedido e pudim da semana"
              : bestSeller
                ? "Mais pedido"
                : "Pudim da semana"
          }
        >
          {bestSeller && <Crown size={14} aria-hidden="true" />}
          {weekly && <Sparkles size={14} aria-hidden="true" />}
        </div>
      )}
      <div className="relative aspect-square overflow-hidden bg-[#FFF5E6]">
        {product.image && imageStatus !== "error" ? (
          <Image
            ref={imageRef}
            src={product.image}
            alt={product.name}
            fill
            unoptimized
            decoding="sync"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onLoad={(event) => {
              void handleImageLoad(event.currentTarget);
            }}
            onError={() => setImageStatus("error")}
            className={`h-full w-full object-cover transition-[opacity,transform] duration-500 group-hover:scale-105 ${
              imageStatus === "loaded" ? "opacity-100" : "opacity-0"
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-muted-foreground">
            {imageStatus === "error" ? "Imagem indisponível" : "Sem imagem"}
          </div>
        )}
      </div>

      <div className="p-4 md:p-5">
        <h3 className="text-lg font-semibold text-foreground">
          {product.name}
        </h3>

        <p className="mt-1 text-sm text-muted-foreground">
          {product.description}
        </p>

        <div className="mt-3 flex gap-2 flex-wrap">
          {product.sizes.map((size, idx) => (
            <motion.button
              key={`${size.label}-${idx}`}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedSize(idx)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-all duration-200 ${
                selectedSize === idx
                  ? "bg-primary text-primary-foreground shadow-md scale-105"
                  : "bg-[#FFF5E6] text-foreground hover:bg-[#f5e2c4]"
              }`}
            >
              {size.label}
            </motion.button>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-xl font-bold text-foreground">
            R$ {product.sizes[selectedSize]?.price.toFixed(2)}
          </span>

          <motion.button
            onClick={handleAdd}
            disabled={added}
            whileTap={{ scale: 0.92 }}
            whileHover={{ scale: 1.05 }}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
              added
                ? "bg-green-600 text-white"
                : "bg-primary text-primary-foreground hover:bg-[var(--primary-hover)]"
            }`}
          >
            <motion.span
              key={added ? "check" : "plus"}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="flex items-center gap-2"
            >
              {added ? <Check size={16} /> : <Plus size={16} />}
              {added ? "Adicionado!" : "Adicionar"}
            </motion.span>
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
