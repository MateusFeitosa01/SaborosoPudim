"use client";

export const dynamic = "force-dynamic";

import Header from "@/components/Header";
import { useCart } from "@/components/contexts/cartContext";
import { Button } from "@/components/ui/button";
import { CopyCode } from "@/components/ui/copy-code";
import { createOrder, resolveOrderItems } from "@/lib/services/orders";
import { getApiErrorMessage } from "@/lib/api";
import type { CartItem } from "@/components/contexts/cartContext";
import { ArrowLeft, Loader2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import Link from "next/link";
import { useLoading, useLoadingRouter } from "@/components/contexts/loadingContext";
import { useEffect, useRef, useState } from "react";

const WHATSAPP_PHONE = "5583999883708";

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
  const [orderError, setOrderError] = useState<string | null>(null);
  const orderLock = useRef(false);
  const router = useLoadingRouter();
  const { startLoading, stopLoading } = useLoading();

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
      startLoading("finish-order");

      const orderItems = await resolveOrderItems(items);

      const order = await createOrder({
        name: checkoutData?.name || "",
        email: checkoutData?.email || "",
        whatsapp: checkoutData?.whatsapp || "",
        delivery_method: checkoutData?.deliveryMethod || "entrega",
        delivery_date: checkoutData.deliveryDate
          ? checkoutData.deliveryDate.toISOString().split("T")[0]
          : "",
        address_cep: checkoutData?.deliveryMethod === "entrega" ? checkoutData?.address_cep : null,
        address_rua: checkoutData?.deliveryMethod === "entrega" ? checkoutData?.address_rua : null,
        address_bairro: checkoutData?.deliveryMethod === "entrega" ? checkoutData?.address_bairro : null,
        address_numero: checkoutData?.deliveryMethod === "entrega" ? checkoutData?.address_numero : null,
        address_complemento: checkoutData?.deliveryMethod === "entrega" ? checkoutData?.address_complemento : null,
        address_referencia: checkoutData?.deliveryMethod === "entrega" ? checkoutData?.address_referencia : null,
      }, orderItems);

      orderCreated = true;
      setLastOrder({
        id: order.id,
        orderCode: order.trackingCode,
        total,
        items,
        paymentMethod: checkoutData?.paymentMethod || "pix",
        deliveryMethod: checkoutData?.deliveryMethod,
      });

      clearCart();

      router.push(
        `/confirmacao?code=${encodeURIComponent(order.trackingCode)}&payment=${encodeURIComponent(checkoutData.paymentMethod || "pix")}`,
      );
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("Erro ao finalizar pedido:", error);
      }
      setOrderError(getApiErrorMessage(error));
    } finally {
      stopLoading("finish-order");
      if (!orderCreated) {
        orderLock.current = false;
        setLoading(false);
      }
    }
  }

  if (!hydrated || items.length === 0 || !checkoutData?.deliveryDate) return null;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <Header title="Pagamento" />

      <main className="flex min-h-0 flex-1 flex-col">
        <div className="scrollbar-gold min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-4 lg:px-10">
            <Link
              href="/checkout"
              className="flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Voltar
            </Link>

            {/* RESUMO DO PEDIDO */}
            <div className="rounded-xl border bg-card p-6">
              <h2 className="mb-4 font-semibold">Resumo do Pedido</h2>

              {items.map((item: CartItem, index: number) => (
                <div
                  key={`${item.productId}-${item.size}-${index}`}
                  className="mb-2 flex justify-between text-sm"
                >
                  <span>
                    {item.productName}
                    <span className="text-muted-foreground"> ({item.size})</span>{" "}
                    x {item.quantity}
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

              <CopyCode code={pixCode} />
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

            {orderError && (
              <p className="text-sm text-destructive" role="alert">
                {orderError} Se o problema persistir,{" "}
                <a
                  href={`https://wa.me/${WHATSAPP_PHONE}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium underline"
                >
                  fale conosco pelo WhatsApp.
                </a>
                .
              </p>
            )}
          </div>
        </div>

        <div className="relative z-30 w-full shrink-0 border-t border-border bg-background py-4 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] md:flex md:min-h-[97px] md:items-center">
          <div className="mx-auto flex w-full max-w-7xl justify-end px-5 md:px-4 lg:px-10">
            <Button
              onClick={handleFinishOrder}
              disabled={loading}
              data-loading-managed="true"
              className="w-full md:w-auto"
            >
              {loading ? (
                <>
                  <Loader2
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  Carregando...
                </>
              ) : (
                "Finalizar Pedido"
              )}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}