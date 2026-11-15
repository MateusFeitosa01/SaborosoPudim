"use client";

export const dynamic = "force-dynamic";

import Header from "@/components/Header";
import { useCart } from "@/components/contexts/cartContext";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import { createOrder } from "@/lib/services/orders";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

interface CartItem {
  productId: string;
  productName: string;
  size: string;
  sizeId: string | number;
  price: number;
  quantity: number;
}

export default function Pagamento() {
  const [loading, setLoading] = useState(false);
  const [copyingPix, setCopyingPix] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const orderLock = useRef(false);
  const pixCopyLock = useRef(false);
  const router = useRouter();

  const { items, total, checkoutData, setLastOrder, clearCart } = useCart();

  const pixCode =
    "00020101021126580014br.gov.bcb.pix01362d2fc313-ecfc-4a9c-9848-12257ab40d125204000053039865802BR5920MATEUS M Y M FEITOSA6011JOAO PESSOA62070503***6304AB02";

  async function handleCopyPix() {
    if (pixCopyLock.current) return;

    pixCopyLock.current = true;
    setCopyingPix(true);
    try {
      await navigator.clipboard.writeText(pixCode);
      alert("Código PIX copiado!");
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("Erro ao copiar o código PIX:", error);
      }
      alert("Não foi possível copiar o código agora. Tente novamente ou use o QR Code.");
    } finally {
      pixCopyLock.current = false;
      setCopyingPix(false);
    }
  }

  async function handleFinishOrder() {
    if (orderLock.current) return;
    setOrderError(null);

    // Valida os dados antes de enviar o pedido ao Django.
    if (!checkoutData?.deliveryDate) {
      alert("Selecione uma data de entrega antes de continuar.");
      return;
    }

    orderLock.current = true;
    let orderCreated = false;
    try {
      setLoading(true);

      const order = await createOrder({
        name: checkoutData?.name || "",
        email: checkoutData?.email || "",
        whatsapp: checkoutData?.whatsapp || "",
        delivery_method: checkoutData?.deliveryMethod || "entrega",
        delivery_date: checkoutData.deliveryDate
          ? checkoutData.deliveryDate.toISOString().split("T")[0]
          : "",
        address_rua: checkoutData?.deliveryMethod === "entrega" ? checkoutData?.address_rua : null,
        address_bairro: checkoutData?.deliveryMethod === "entrega" ? checkoutData?.address_bairro : null,
        address_numero: checkoutData?.deliveryMethod === "entrega" ? checkoutData?.address_numero : null,
        address_complemento: checkoutData?.deliveryMethod === "entrega" ? checkoutData?.address_complemento : null,
        address_referencia: checkoutData?.deliveryMethod === "entrega" ? checkoutData?.address_referencia : null,
      }, items.map((item: CartItem) => ({
        productId: item.productId,
        sizeId: item.sizeId,
        quantity: item.quantity,
      })));

      orderCreated = true;
      setLastOrder({
        id: order.id,
        total,
        items,
      });

      clearCart();

      router.push("/confirmacao");
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("Erro ao finalizar pedido:", error);
      }
      setOrderError(getApiErrorMessage());
    } finally {
      if (!orderCreated) {
        orderLock.current = false;
        setLoading(false);
      }
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="container px-5 py-15 md:py-12 lg:px-115">
        <div className="space-y-6">
          <h1 className="text-2xl font-bold">Pagamento</h1>

          

          {/* RESUMO DO PEDIDO */}
          <div className="bg-card p-6 rounded-xl border">
            <h2 className="font-semibold mb-4">Resumo do Pedido</h2>

            {items.map((item: CartItem, index: number) => (
              <div
                key={`${item.productId}-${item.size}-${index}`}
                className="flex justify-between mb-2 text-sm"
              >
                <span>
                  {item.productName} x {item.quantity}
                </span>
                <span>
                  R$ {(item.price * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}

            <div className="border-t mt-4 pt-4 flex justify-between font-bold">
              <span>Total</span>
              <span>R$ {total.toFixed(2)}</span>
            </div>
          </div>

          {/* PIX */}
          <div className="bg-card p-6 rounded-xl border text-center space-y-4">
            <h2 className="font-semibold">Pagamento via PIX</h2>

            <Image
              src="/pix.png"
              alt="QR Code PIX"
              width={200}
              height={200}
              className="mx-auto"
            />

            <p className="text-sm text-muted-foreground">
              Escaneie ou copie o código abaixo:
            </p>

            <Button onClick={handleCopyPix} disabled={copyingPix} className="w-full">
              {copyingPix ? "Copiando..." : "Copiar código PIX"}
            </Button>
          </div>
            {/* 📢 CAIXA DE AVISO WHATSAPP */}
          <div className="bg-yellow-50 border border-yellow-300 text-yellow-800 p-4 rounded-xl text-sm space-y-1">
            <p className="font-semibold">📢 Importante</p>
            <p>
              Após finalizar o pedido, envie o comprovante de pagamento pelo WhatsApp
              junto com o código do seu pedido para confirmarmos sua compra.
            </p>
          </div>
          {/* FINALIZAR */}
          <Button
            onClick={handleFinishOrder}
            disabled={loading}
            className="w-full"
          >
            {loading ? "Finalizando..." : "Finalizar Pedido"}
          </Button>
          {orderError && (
            <p className="text-sm text-destructive" role="alert">
              {orderError}
            </p>
          )}

          <Button
            variant="outline"
            onClick={() => router.back()}
            className="w-full"
          >
            Voltar
          </Button>
        </div>
      </div>
    </div>
  );
}