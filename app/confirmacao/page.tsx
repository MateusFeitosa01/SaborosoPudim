"use client";

export const dynamic = "force-dynamic";

import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import {
  getOrderByTrackingCode,
  type TrackedOrder,
} from "@/lib/services/orders";
import { motion } from "framer-motion";
import { CheckCircle, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

const phone = "5583999883708";

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  pix: "PIX",
  debito: "Débito",
  credito: "Crédito",
};

function formatCurrency(value: string | number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value));
}

function formatDeliveryDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("pt-BR");
}

export default function Confirmacao() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh items-center justify-center">
          <Loader2
            className="size-10 animate-spin text-primary"
            aria-label="Carregando"
          />
        </div>
      }
    >
      <ConfirmationContent />
    </Suspense>
  );
}

type ConfirmationState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; order: TrackedOrder };

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const orderCode = searchParams.get("code")?.trim() ?? "";
  const paymentMethod = searchParams.get("payment");

  return (
    <ConfirmationOrder
      key={`${orderCode}-${paymentMethod ?? ""}`}
      orderCode={orderCode}
      paymentMethod={paymentMethod}
    />
  );
}

function ConfirmationOrder({
  orderCode,
  paymentMethod,
}: {
  orderCode: string;
  paymentMethod: string | null;
}) {
  const [retryCount, setRetryCount] = useState(0);
  const [requestState, setRequestState] = useState<ConfirmationState>(() =>
    orderCode
      ? { status: "loading" }
      : {
          status: "error",
          message: "Confira as informações e tente novamente.",
        },
  );

  useEffect(() => {
    const controller = new AbortController();

    if (!orderCode) return () => controller.abort();

    getOrderByTrackingCode(orderCode, controller.signal)
      .then((order) => setRequestState({ status: "success", order }))
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          if (process.env.NODE_ENV !== "production") {
            console.error(
              "Erro ao consultar pedido para confirmação:",
              requestError,
            );
          }
          setRequestState({
            status: "error",
            message: "Confira o código do pedido e tente novamente.",
          });
        }
      });

    return () => controller.abort();
  }, [orderCode, retryCount]);

  const order = requestState.status === "success" ? requestState.order : null;
  const loading = requestState.status === "loading";
  const error = requestState.status === "error" ? requestState.message : null;
  const itemsList = order?.items
    .map(
      (item) =>
        `  • ${item.product_name} (${item.size}) x${item.quantity} - ${formatCurrency(item.subtotal)}`,
    )
    .join("\n");
  const paymentMethodLabel =
    PAYMENT_METHOD_LABELS[paymentMethod ?? "pix"] ?? "PIX";

  const message = order
    ? [
        "Olá! Seguem os dados do meu pedido:",
        "",
        `*Código do pedido:* ${order.tracking_code}`,
        "",
        "*Itens do pedido:*",
        itemsList ?? "",
        "",
        "",
        `*Valor do pedido:* ${formatCurrency(order.total)}`,
        `*Método de pagamento:* ${paymentMethodLabel}`,
      ].join("\n")
    : "";
  const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  const trackingUrl = `/acompanhar-pedido?code=${encodeURIComponent(orderCode)}&payment=${encodeURIComponent(paymentMethod ?? "pix")}`;
  const isPix = paymentMethod === "pix" || paymentMethod === null;
  const whatsappButtonLabel = isPix
    ? "Enviar comprovante via WhatsApp"
    : "Pagar pelo WhatsApp";

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <Header showCart={false} />

      <main className="flex min-h-0 flex-1 flex-col">
        <div className="scrollbar-gold min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mx-auto w-full max-w-7xl px-4 py-8 text-center lg:px-10"
          >
            <div className="mx-auto w-full max-w-7xl text-center">
              {loading ? (
                <div
                  className="flex min-h-64 flex-col items-center justify-center gap-4"
                  role="status"
                >
                  <Loader2
                    className="size-10 animate-spin text-primary"
                    aria-hidden="true"
                  />
                  <p className="text-muted-foreground">
                    Confirmando os dados do pedido...
                  </p>
                </div>
              ) : error ? (
                <div className="mx-auto flex min-h-64 max-w-xl flex-col items-center justify-center gap-4">
                  <XCircle
                    className="size-12 text-destructive"
                    aria-hidden="true"
                  />
                  <h1 className="text-3xl font-bold sm:text-4xl">
                    Pedido não concluído
                  </h1>
                  <p className="text-muted-foreground">
                    Não foi possível confirmar os dados do seu pedido. Tente
                    novamente. Se o problema persistir, fale conosco pelo
                    WhatsApp.
                  </p>
                  <p className="text-sm text-destructive" role="alert">
                    {error}
                  </p>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button
                      type="button"
                      onClick={() => {
                        setRequestState({ status: "loading" });
                        setRetryCount((count) => count + 1);
                      }}
                    >
                      Tentar novamente
                    </Button>
                    <a
                      href={`https://wa.me/${phone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium"
                    >
                      Falar pelo WhatsApp
                    </a>
                  </div>
                </div>
              ) : order ? (
                <>
                  <div className="mb-8">
                    <CheckCircle className="mx-auto mb-4 h-10 w-10 text-green-500" />
                    <h1 className="mb-4 text-4xl font-bold">
                      Pedido Feito Com Sucesso!
                    </h1>
                    <p className="mb-2 text-lg font-semibold text-primary">
                      Código do pedido: {order.tracking_code}
                    </p>
                    <p className="text-muted-foreground">
                      Obrigado por escolher a Saboroso Pudim!
                    </p>
                  </div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="mb-8 rounded-lg bg-card p-6 text-left shadow-sm"
                  >
                    <h2 className="mb-4 text-xl font-semibold">
                      Resumo do pedido
                    </h2>
                    <div className="space-y-3">
                      {order.items.map((item, index) => (
                        <div
                          key={`${item.product_name}-${item.size}-${index}`}
                          className="flex justify-between gap-4"
                        >
                          <div>
                            <p>{item.product_name}</p>
                            <p className="text-sm text-muted-foreground">
                              {item.size} x {item.quantity}
                            </p>
                          </div>
                          <p className="shrink-0">
                            {formatCurrency(item.subtotal)}
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 space-y-2 border-t pt-4">
                      <div className="flex justify-between gap-4">
                        <span>Recebimento</span>
                        <span>
                          {order.delivery_method === "entrega"
                            ? "Entrega"
                            : "Retirada"}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span>Data</span>
                        <span>{formatDeliveryDate(order.delivery_date)}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span>Método de pagamento</span>
                        <span>{paymentMethodLabel}</span>
                      </div>
                      <div className="flex justify-between border-t pt-3 font-semibold">
                        <span>Total</span>
                        <span>{formatCurrency(order.total)}</span>
                      </div>
                    </div>
                  </motion.div>

                  {order.delivery_method === "retirada" ? (
                    <div className="mb-6 rounded border border-amber-200 bg-amber-50 p-4 text-left text-amber-900">
                      <p className="font-semibold">Endereço para retirada</p>
                      <p className="mt-1">
                        Rua Universitario Meinardo Cabral de Vasconeclos Junior,
                        20
                      </p>
                    </div>
                  ) : (
                    <div className="mb-6 rounded border border-amber-200 bg-amber-50 p-4 text-amber-900">
                      <p className="font-semibold">
                        Informação sobre a entrega
                      </p>
                      <p className="mt-1">
                        A entrega é realizada por aplicativo de transporte, como
                        Uber ou 99Pop. O valor da corrida não está incluído no
                        pedido e deve ser pago pelo cliente diretamente ao
                        motorista no dia da entrega.
                      </p>
                    </div>
                  )}

                  <div className="mb-6 rounded bg-blue-50 p-4">
                    <p>
                      📱 Clique no botão abaixo e{" "}
                      {isPix
                        ? "envie o comprovante de pagamento"
                        : "realize o pagamento"}{" "}
                      pelo WhatsApp.
                    </p>
                  </div>
                </>
              ) : null}
            </div>
          </motion.div>
        </div>

        {!loading && !error && order && (
          <div className="relative z-30 w-full shrink-0 border-t border-border bg-background py-4 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] md:flex md:min-h-[97px] md:items-center">
            <div className="mx-auto flex w-full max-w-7xl flex-col-reverse gap-3 px-5 sm:flex-row sm:justify-between md:px-4 lg:px-10">
              <Link
                href={trackingUrl}
                className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium"
              >
                Acompanhar pedido
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto"
              >
                <Button className="w-full sm:w-auto">
                  {whatsappButtonLabel}
                </Button>
              </a>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
