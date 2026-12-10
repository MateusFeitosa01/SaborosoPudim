"use client";

export const dynamic = "force-dynamic";

import Header from "@/components/Header";
import { useCart, type PaymentMethod } from "@/components/contexts/cartContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getOrderByTrackingCode,
  type TrackedOrder,
} from "@/lib/services/orders";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  CircleX,
  ClipboardList,
  CookingPot,
  Loader2,
  PackageCheck,
  Truck,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: "PIX",
  debito: "Débito",
  credito: "Crédito",
};

const ORDER_PROGRESS_STEPS: {
  status: string;
  label: string;
  icon: LucideIcon;
}[] = [
  { status: "pendente", label: "Pendente", icon: ClipboardList },
  { status: "confirmado", label: "Confirmado", icon: BadgeCheck },
  { status: "preparando", label: "Preparando", icon: CookingPot },
  { status: "pronto", label: "Pronto", icon: PackageCheck },
  { status: "saiu_entrega", label: "Em rota de entrega", icon: Truck },
  { status: "entregue", label: "Entregue", icon: CheckCircle2 },
  { status: "cancelado", label: "Cancelado", icon: CircleX },
];

const WHATSAPP_PHONE = "5583999883708";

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

function formatStatusDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("pt-BR");
}

function getCustomerSearchError(error: unknown) {
  const status =
    error instanceof Error &&
    "status" in error &&
    typeof error.status === "number"
      ? error.status
      : null;

  if (status === 400 || status === 404) {
    return "Não encontramos um pedido com esse código. Confira e tente novamente.";
  }

  return "Não foi possível consultar o pedido agora. Tente novamente em instantes.";
}

export default function AcompanharPedido() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh items-center justify-center">
          <Loader2
            className="size-8 animate-spin text-primary"
            aria-label="Carregando"
          />
        </div>
      }
    >
      <TrackingPageContent />
    </Suspense>
  );
}

function TrackingPageContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code")?.trim().toUpperCase() ?? "";
  const initialPaymentMethod = searchParams.get("payment");

  return (
    <TrackingPage
      key={`${initialCode}-${initialPaymentMethod ?? ""}`}
      initialCode={initialCode}
      initialPaymentMethod={initialPaymentMethod}
    />
  );
}

type SearchRequest = { code: string };
type SearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; order: TrackedOrder };

function TrackingPage({
  initialCode,
  initialPaymentMethod,
}: {
  initialCode: string;
  initialPaymentMethod: string | null;
}) {
  const { lastOrder } = useCart();
  const initialSearchRequest =
    /^[A-Z0-9]{6}$/.test(initialCode) && initialCode
      ? { code: initialCode }
      : null;
  const [codeInput, setCodeInput] = useState(initialCode);
  const [searchRequest, setSearchRequest] = useState<SearchRequest | null>(
    initialSearchRequest,
  );
  const [searchState, setSearchState] = useState<SearchState>(() =>
    initialCode
      ? initialSearchRequest
        ? { status: "loading" }
        : {
            status: "error",
            message: "Informe um código válido com 6 caracteres alfanuméricos.",
          }
      : { status: "idle" },
  );

  useEffect(() => {
    if (!searchRequest) return;

    const controller = new AbortController();

    getOrderByTrackingCode(searchRequest.code, controller.signal)
      .then((order) => setSearchState({ status: "success", order }))
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          if (process.env.NODE_ENV !== "production") {
            console.error(
              "Erro ao consultar rastreamento do pedido:",
              requestError,
            );
          }
          setSearchState({
            status: "error",
            message: getCustomerSearchError(requestError),
          });
        }
      });

    return () => controller.abort();
  }, [searchRequest]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = codeInput.trim().toUpperCase();
    setCodeInput(code);
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      setSearchRequest(null);
      setSearchState({
        status: "error",
        message: "Informe um código válido com 6 caracteres alfanuméricos.",
      });
      return;
    }

    setSearchState({ status: "loading" });
    setSearchRequest({ code });
  }

  const order = searchState.status === "success" ? searchState.order : null;
  const loading = searchState.status === "loading";
  const error = searchState.status === "error" ? searchState.message : null;

  const paymentMethod =
    initialPaymentMethod === "pix" ||
    initialPaymentMethod === "debito" ||
    initialPaymentMethod === "credito"
      ? initialPaymentMethod
      : order && lastOrder?.orderCode === order.tracking_code
      ? lastOrder.paymentMethod
      : undefined;
  const progressSteps = ORDER_PROGRESS_STEPS.filter(
    (step) =>
      step.status !== "saiu_entrega" || order?.delivery_method === "entrega",
  );
  const currentProgressIndex = progressSteps.findIndex(
    (step) => step.status === order?.status,
  );
  const historyStatuses = new Set(
    order?.status_history.map((entry) => entry.status) ?? [],
  );
  const cancelMessage = order
    ? `Olá! Gostaria de solicitar o cancelamento do pedido #${order.tracking_code}.`
    : "";
  const cancelUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(cancelMessage)}`;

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
                Informe o código de 6 caracteres para acompanhar cada etapa.
              </p>

              <form
                onSubmit={handleSearch}
                className="mx-auto mt-7 w-full rounded-2xl border border-border bg-card p-3 shadow-md sm:mt-8 sm:p-4"
              >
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
                    placeholder="Ex.: A1B2C3"
                    value={codeInput}
                    onChange={(event) =>
                      setCodeInput(event.target.value.toUpperCase())
                    }
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "order-search-error" : undefined}
                    maxLength={6}
                    autoComplete="off"
                    className="h-11 border-0 bg-transparent px-3 shadow-none focus-visible:border-0 focus-visible:ring-0"
                  />
                  <Button
                    type="submit"
                    disabled={loading}
                    className="h-11 shrink-0 px-4 sm:px-6"
                  >
                    {loading ? (
                      <>
                        <Loader2
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                        Buscando...
                      </>
                    ) : (
                      "Verificar"
                    )}
                  </Button>
                </div>
                {error && (
                  <p
                    id="order-search-error"
                    className="mt-3 text-left text-sm text-destructive"
                    role="alert"
                  >
                    {error} Se o problema persistir,{" "}
                    <a
                      href={`https://wa.me/${WHATSAPP_PHONE}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium underline"
                    >
                      fale conosco pelo WhatsApp
                    </a>
                    .
                  </p>
                )}
              </form>
            </section>

            {loading && (
              <div className="mt-8 flex items-center justify-center gap-3 text-muted-foreground">
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                <p role="status">Buscando os dados do pedido...</p>
              </div>
            )}

            {order && (
              <>
                <section
                  aria-labelledby="order-details-title"
                  className="mx-auto mt-8 w-full rounded-2xl border border-border bg-card p-5 shadow-md sm:p-8"
                >
                  <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <h2
                      id="order-details-title"
                      className="font-heading text-lg font-semibold sm:text-xl"
                    >
                      Pedido #{order.tracking_code}
                    </h2>
                  </div>

                  <div className="space-y-4">
                    <div className="divide-y">
                      {order.items.map((item, index) => (
                        <div
                          key={`${item.product_name}-${item.size}-${index}`}
                          className="flex justify-between gap-4 py-3 first:pt-0 last:pb-0"
                        >
                          <div>
                            <p className="font-medium">{item.product_name}</p>
                            <p className="text-sm text-muted-foreground">
                              {item.size} x {item.quantity}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p>{formatCurrency(item.subtotal)}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatCurrency(item.price)} cada
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <dl className="space-y-2 border-t pt-4 text-sm">
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted-foreground">Recebimento</dt>
                        <dd>
                          {order.delivery_method === "entrega"
                            ? "Entrega"
                            : "Retirada"}
                        </dd>
                      </div>
                      {paymentMethod && (
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">
                            Método de pagamento
                          </dt>
                          <dd className="text-right">
                            {PAYMENT_METHOD_LABELS[paymentMethod]}
                          </dd>
                        </div>
                      )}
                      <div className="flex justify-between gap-4">
                        <dt className="text-muted-foreground">
                          Data de entrega
                        </dt>
                        <dd>{formatDeliveryDate(order.delivery_date)}</dd>
                      </div>
                      <div className="flex justify-between gap-4 border-t pt-3 font-semibold">
                        <dt>Total</dt>
                        <dd>{formatCurrency(order.total)}</dd>
                      </div>
                    </dl>
                  </div>
                </section>

                <section
                  aria-labelledby="order-history-title"
                  className="mx-auto mt-8 w-full rounded-2xl border border-border bg-card p-5 shadow-md sm:p-8"
                >
                  <h2
                    id="order-history-title"
                    className="mb-6 font-heading text-lg font-semibold sm:text-xl"
                  >
                    Etapas do pedido
                  </h2>
                  <ol className="space-y-0">
                    {progressSteps.map(
                      ({ status, label, icon: Icon }, index) => {
                        const nextStep = progressSteps[index + 1];
                        const isCurrent = status === order.status;
                        const isCanceled = order.status === "cancelado";
                        const isCompleted = isCanceled
                          ? historyStatuses.has(status)
                          : !isCurrent &&
                            (historyStatuses.has(status) ||
                              (currentProgressIndex >= 0 &&
                                index < currentProgressIndex));
                        const connectorIsActive = nextStep
                          ? isCanceled
                            ? historyStatuses.has(status) &&
                              (nextStep.status === "cancelado" ||
                                historyStatuses.has(nextStep.status))
                            : currentProgressIndex > index
                          : false;
                        const historyEntry = order.status_history.find(
                          (entry) => entry.status === status,
                        );
                        const statusStyle =
                          isCurrent && isCanceled
                            ? "border-destructive bg-destructive/10 text-destructive"
                            : isCurrent || isCompleted
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border bg-muted/60 text-muted-foreground";

                        return (
                          <li
                            key={status}
                            className="relative flex min-h-[4.5rem] gap-4 pb-4 last:min-h-0 last:pb-0 sm:gap-5"
                          >
                            {nextStep && (
                              <span
                                aria-hidden="true"
                                className={`absolute left-[1.3125rem] top-11 h-[calc(100%-2.75rem)] w-0.5 sm:left-[1.4375rem] ${
                                  connectorIsActive
                                    ? isCanceled
                                      ? "bg-destructive"
                                      : "bg-primary"
                                    : "bg-border"
                                }`}
                              />
                            )}
                            <span
                              aria-current={isCurrent ? "step" : undefined}
                              className={`relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full border-2 sm:size-12 ${statusStyle}`}
                            >
                              <Icon
                                className="size-5 sm:size-[1.35rem]"
                                aria-hidden="true"
                              />
                            </span>
                            <div className="flex min-h-11 flex-col justify-center text-left">
                              <span
                                className={
                                  isCurrent || isCompleted
                                    ? "font-semibold"
                                    : "font-medium text-muted-foreground"
                                }
                              >
                                {label}
                              </span>
                              {historyEntry && (
                                <time
                                  dateTime={historyEntry.created_at}
                                  className="text-xs text-muted-foreground"
                                >
                                  {formatStatusDate(historyEntry.created_at)}
                                </time>
                              )}
                            </div>
                          </li>
                        );
                      },
                    )}
                  </ol>
                </section>
              </>
            )}
          </div>
        </div>
      </main>

      {order?.status === "pendente" && (
        <div className="relative z-30 w-full shrink-0 border-t border-border bg-background py-4 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] md:flex md:min-h-[97px] md:items-center">
          <div className="mx-auto flex w-full max-w-7xl justify-end px-5 md:px-4 lg:px-10">
            <a
              href={cancelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full md:w-auto"
            >
              <Button variant="destructive" className="w-full md:w-auto">
                Cancelar pedido
              </Button>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
