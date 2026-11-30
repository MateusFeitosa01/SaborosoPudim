"use client";

export const dynamic = "force-dynamic";

import Header from "@/components/Header";
import { useCart } from "@/components/contexts/cartContext";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api";
import { createOrder } from "@/lib/services/orders";
import { generateOrderCode } from "@/lib/utils";
import type { CartItem } from "@/components/contexts/cartContext";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const PIX_PAYLOAD_TEMPLATE =
  "00020101021126580014br.gov.bcb.pix01362d2fc313-ecfc-4a9c-9848-12257ab40d125204000053039865802BR5920MATEUS M Y M FEITOSA6011JOAO PESSOA62070503***";

function calculatePixCrc(payload: string) {
  let crc = 0xffff;

  for (let index = 0; index < payload.length; index++) {
    crc ^= payload.charCodeAt(index) << 8;

    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000) !== 0 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function createPixPayload(amount: number) {
  const formattedAmount = amount.toFixed(2);
  const amountField = `54${formattedAmount.length
    .toString()
    .padStart(2, "0")}${formattedAmount}`;
  const amountPosition = PIX_PAYLOAD_TEMPLATE.indexOf("5802BR");

  if (amountPosition === -1) {
    throw new Error("O payload PIX não contém o campo de país esperado.");
  }

  const payloadWithAmount = `${PIX_PAYLOAD_TEMPLATE.slice(0, amountPosition)}${amountField}${PIX_PAYLOAD_TEMPLATE.slice(amountPosition)}6304`;

  return `${payloadWithAmount}${calculatePixCrc(payloadWithAmount)}`;
}

export default function Pagamento() {
  const [loading, setLoading] = useState(false);
  const [copyingPix, setCopyingPix] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const orderLock = useRef(false);
  const pixCopyLock = useRef(false);
  const router = useRouter();

  const { items, total, checkoutData, setLastOrder, clearCart, hydrated } = useCart();

  const pixCode = createPixPayload(total);

  useEffect(() => {
    if (!hydrated || orderLock.current) return;

    if (items.length === 0) {
      router.replace("/cestinha");
    } else if (!checkoutData?.deliveryDate) {
      router.replace("/checkout");
    }
  }, [checkoutData?.deliveryDate, hydrated, items.length, router]);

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

    if (items.length === 0) {
      router.replace("/cestinha");
      return;
    }

    // Valida os dados antes de enviar o pedido ao Django.
    if (!checkoutData?.deliveryDate) {
      router.replace("/checkout");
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
        orderCode: generateOrderCode(),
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

  if (!hydrated || items.length === 0 || !checkoutData?.deliveryDate) return null;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <Header />

      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="shrink-0 bg-background px-5 py-4 text-center font-heading text-3xl font-bold md:text-4xl">
          Pagamento
        </h1>

        <div className="scrollbar-gold min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-4 md:py-6">
            {/* RESUMO DO PEDIDO */}
            <div className="rounded-xl border bg-card p-6">
              <h2 className="mb-4 font-semibold">Resumo do Pedido</h2>

              {items.map((item: CartItem, index: number) => (
                <div
                  key={`${item.productId}-${item.size}-${index}`}
                  className="mb-2 flex justify-between text-sm"
                >
                  <span>
                    {item.productName} x {item.quantity}
                  </span>
                  <span>R$ {(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}

              <div className="mt-4 flex justify-between border-t pt-4 font-bold">
                <span>Total</span>
                <span>R$ {total.toFixed(2)}</span>
              </div>
            </div>

            {/* PIX */}
            <div className="space-y-4 rounded-xl border bg-card p-6 text-center">
              <h2 className="font-semibold">Pagamento via PIX</h2>

              <QRCodeSVG value={pixCode} size={200} className="mx-auto" />

              <p className="text-sm text-muted-foreground">
                Escaneie ou copie o código abaixo:
              </p>

              <Button
                onClick={handleCopyPix}
                disabled={copyingPix}
                className="w-full"
              >
                {copyingPix ? "Copiando..." : "Copiar código PIX"}
              </Button>
            </div>
            {/* 📢 CAIXA DE AVISO WHATSAPP */}
            <div className="space-y-1 rounded-xl border border-yellow-300 bg-yellow-50 p-4 text-sm text-yellow-800">
              <p className="font-semibold">📢 Importante</p>
              <p>
                Após finalizar o pedido, envie o comprovante de pagamento pelo
                WhatsApp junto com o código do seu pedido para confirmarmos sua
                compra.
              </p>
            </div>

            {/* FINALIZAR */}
            <div className="flex flex-col gap-3 md:flex-row">
              <Button
                onClick={handleFinishOrder}
                disabled={loading}
                className="w-full md:flex-1"
              >
                {loading ? "Finalizando..." : "Finalizar Pedido"}
              </Button>

              <Button
                variant="outline"
                onClick={() => router.back()}
                className="w-full md:flex-1"
              >
                Voltar
              </Button>
            </div>

            {orderError && (
              <p className="text-sm text-destructive" role="alert">
                {orderError}
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}