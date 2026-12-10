"use client";

export const dynamic = "force-dynamic";

import Header from "@/components/Header";
import {
  useCart,
  type CheckoutData,
  type PaymentMethod,
} from "@/components/contexts/cartContext";
import {
  useLoading,
  useLoadingRouter,
} from "@/components/contexts/loadingContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  createOrder,
  lookupAddressByCep,
  resolveOrderItems,
} from "@/lib/services/orders";
import { getApiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  Loader2,
  MapPin,
  Phone,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const WHATSAPP_PHONE = "5583999883708";

/* =========================
   📌 MÁSCARA DE TELEFONE
========================= */
function formatPhone(value: string) {
  const numbers = value.replace(/\D/g, "").slice(0, 11);

  if (numbers.length <= 2) return numbers;

  if (numbers.length <= 6) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
  }

  if (numbers.length <= 10) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 6)}-${numbers.slice(6)}`;
  }

  return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
}

function formatCep(value: string) {
  const numbers = value.replace(/\D/g, "").slice(0, 8);

  return numbers.length > 5
    ? `${numbers.slice(0, 5)}-${numbers.slice(5)}`
    : numbers;
}

function formatDateForInput(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDateForDisplay(date: Date) {
  return formatDateForInput(date).split("-").reverse().join("-");
}

function addMonthsClamped(date: Date, months: number) {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDayOfMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0,
  ).getDate();
  result.setDate(Math.min(day, lastDayOfMonth));

  return result;
}

export default function Checkout() {
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const orderLock = useRef(false);
  const [cepLookupStatus, setCepLookupStatus] = useState<
    "idle" | "loading" | "not-found" | "unavailable"
  >("idle");

  const {
    items,
    total,
    setCheckoutData,
    setLastOrder,
    clearCart,
    checkoutData,
    hydrated,
  } = useCart();

  const [formData, setFormData] = useState({
    name: checkoutData?.name || "",
    email: checkoutData?.email || "",
    whatsapp: checkoutData?.whatsapp || "",
    deliveryDate: checkoutData?.deliveryDate
      ? checkoutData.deliveryDate.toISOString().split("T")[0]
      : "",
    paymentMethod: (checkoutData?.paymentMethod || "") as PaymentMethod | "",
    deliveryMethod: checkoutData?.deliveryMethod || "entrega",
    address_cep: checkoutData?.address_cep || "",
    address: checkoutData?.address || "",
    address_rua: checkoutData?.address_rua || "",
    address_bairro: checkoutData?.address_bairro || "",
    address_numero: checkoutData?.address_numero || "",
    address_complemento: checkoutData?.address_complemento || "",
    address_referencia: checkoutData?.address_referencia || "",
  });

  const router = useLoadingRouter();
  const { startLoading, stopLoading } = useLoading();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const minDate = new Date(today);
  minDate.setDate(minDate.getDate() + 4);
  const maxDate = addMonthsClamped(today, 2);

  useEffect(() => {
    if (!hydrated || orderLock.current) return;

    if (items.length === 0) {
      router.replace("/cestinha");
    }
  }, [hydrated, items.length, router]);

  const cepDigits = formData.address_cep.replace(/\D/g, "");

  useEffect(() => {
    if (formData.deliveryMethod !== "entrega" || cepDigits.length !== 8) {
      return;
    }

    const controller = new AbortController();

    lookupAddressByCep(cepDigits, controller.signal)
      .then((address) => {
        if (controller.signal.aborted) return;

        setFormData((current) => ({
          ...current,
          address_rua: address.logradouro,
          address_bairro: address.bairro,
        }));
        setErrors((current) => ({
          ...current,
          address_rua: false,
          address_bairro: false,
        }));
        setCepLookupStatus("idle");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        const status =
          error instanceof Error &&
          "status" in error &&
          typeof error.status === "number"
            ? error.status
            : null;
        setCepLookupStatus(
          status === 400 || status === 404 ? "not-found" : "unavailable",
        );
      });

    return () => controller.abort();
  }, [cepDigits, formData.deliveryMethod]);

  if (!hydrated || (items.length === 0 && !orderLock.current)) return null;

  async function handleContinue() {
    if (orderLock.current) return;
    setOrderError(null);

    const deliveryDateIsValid =
      formData.deliveryDate >= formatDateForInput(minDate) &&
      formData.deliveryDate <= formatDateForInput(maxDate);
    const newErrors = {
      name: !formData.name.trim(),
      email: !formData.email.trim(),
      whatsapp: !formData.whatsapp.trim(),
      deliveryDate: !deliveryDateIsValid,
      paymentMethod: !formData.paymentMethod,
      address_rua:
        formData.deliveryMethod === "entrega" && !formData.address_rua.trim(),
      address_bairro:
        formData.deliveryMethod === "entrega" &&
        !formData.address_bairro.trim(),
      address_numero:
        formData.deliveryMethod === "entrega" &&
        !formData.address_numero.trim(),
    };

    setErrors(newErrors);

    if (Object.values(newErrors).some(Boolean)) return;

    const selectedPaymentMethod = formData.paymentMethod as PaymentMethod;
    const nextCheckoutData: CheckoutData = {
      name: formData.name,
      email: formData.email,

      // 🔥 SALVAR SÓ NÚMEROS NO BANCO (boa prática)
      whatsapp: formData.whatsapp.replace(/\D/g, ""),

      deliveryDate: new Date(formData.deliveryDate),
      deliveryMethod: formData.deliveryMethod as "entrega" | "retirada",
      paymentMethod: selectedPaymentMethod,
      address_cep:
        formData.deliveryMethod === "entrega"
          ? formData.address_cep
          : undefined,
      address:
        formData.deliveryMethod === "entrega" ? formData.address : undefined,
      address_rua:
        formData.deliveryMethod === "entrega"
          ? formData.address_rua
          : undefined,
      address_bairro:
        formData.deliveryMethod === "entrega"
          ? formData.address_bairro
          : undefined,
      address_numero:
        formData.deliveryMethod === "entrega"
          ? formData.address_numero
          : undefined,
      address_complemento:
        formData.deliveryMethod === "entrega"
          ? formData.address_complemento
          : undefined,
      address_referencia:
        formData.deliveryMethod === "entrega"
          ? formData.address_referencia
          : undefined,
    };

    setCheckoutData(nextCheckoutData);

    if (selectedPaymentMethod === "pix") {
      router.push("/checkout/pagamento");
      return;
    }

    orderLock.current = true;
    let orderCreated = false;

    try {
      setSubmitting(true);
      startLoading("finish-order");

      const orderItems = await resolveOrderItems(items);

      const order = await createOrder(
        {
          name: nextCheckoutData.name,
          email: nextCheckoutData.email,
          whatsapp: nextCheckoutData.whatsapp,
          delivery_method: nextCheckoutData.deliveryMethod,
          delivery_date: formData.deliveryDate,
          address_cep:
            nextCheckoutData.deliveryMethod === "entrega"
              ? nextCheckoutData.address_cep
              : null,
          address_rua:
            nextCheckoutData.deliveryMethod === "entrega"
              ? nextCheckoutData.address_rua
              : null,
          address_bairro:
            nextCheckoutData.deliveryMethod === "entrega"
              ? nextCheckoutData.address_bairro
              : null,
          address_numero:
            nextCheckoutData.deliveryMethod === "entrega"
              ? nextCheckoutData.address_numero
              : null,
          address_complemento:
            nextCheckoutData.deliveryMethod === "entrega"
              ? nextCheckoutData.address_complemento
              : null,
          address_referencia:
            nextCheckoutData.deliveryMethod === "entrega"
              ? nextCheckoutData.address_referencia
              : null,
        },
        orderItems,
      );

      orderCreated = true;
      setLastOrder({
        id: order.id,
        orderCode: order.trackingCode,
        total,
        items,
        paymentMethod: selectedPaymentMethod,
        deliveryMethod: nextCheckoutData.deliveryMethod,
      });

      clearCart();
      router.push(
        `/confirmacao?code=${encodeURIComponent(order.trackingCode)}&payment=${encodeURIComponent(selectedPaymentMethod)}`,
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
        setSubmitting(false);
      }
    }
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <Header title="Finalizar Pedido" />

      <main className="flex min-h-0 flex-1 flex-col">
        <div className="scrollbar-gold min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
            className="mx-auto w-full max-w-7xl space-y-6 px-4 py-4 lg:px-10"
          >
            <Link
              href="/cestinha"
              className="flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Voltar
            </Link>

            <div className="mx-auto w-full max-w-3xl min-w-0 space-y-4 rounded-xl border bg-card p-4 sm:p-6">
              {/* NOME */}
              <div className="w-full min-w-0">
                <Label>Nome</Label>
                <Input
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  aria-invalid={errors.name}
                />
              </div>

              {/* EMAIL */}
              <div className="w-full min-w-0">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  aria-invalid={errors.email}
                />
              </div>

              {/* WHATSAPP COM MÁSCARA */}
              <div className="w-full min-w-0">
                <Label className="flex items-center gap-2">
                  <Phone size={16} /> WhatsApp
                </Label>

                <Input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={formData.whatsapp}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      whatsapp: formatPhone(e.target.value),
                    })
                  }
                  placeholder="(83) 99999-9999"
                  maxLength={15}
                  aria-invalid={errors.whatsapp}
                />
              </div>

              {/* DATA */}
              <div className="w-full min-w-0">
                <Label className="flex items-center gap-2">
                  <Calendar size={16} /> Data de Entrega *
                </Label>

                <Input
                  type="date"
                  min={formatDateForInput(minDate)}
                  max={formatDateForInput(maxDate)}
                  value={formData.deliveryDate}
                  onChange={(e) => {
                    setFormData({
                      ...formData,
                      deliveryDate: e.target.value,
                    });
                    setErrors({ ...errors, deliveryDate: false });
                  }}
                  aria-invalid={errors.deliveryDate}
                  required
                />
                {errors.deliveryDate && (
                  <p className="mt-1 text-xs text-red-500">
                    Selecione uma data entre {formatDateForDisplay(minDate)} e{" "}
                    {formatDateForDisplay(maxDate)}.
                  </p>
                )}
              </div>

              {/* MÉTODO DE PAGAMENTO */}
              <div className="w-full min-w-0">
                <Label
                  htmlFor="payment-method"
                  className="flex items-center gap-2"
                >
                  <CreditCard size={16} /> Método de Pagamento *
                </Label>

                <Select
                  value={formData.paymentMethod}
                  onValueChange={(value) => {
                    setFormData({
                      ...formData,
                      paymentMethod: value as PaymentMethod,
                    });
                    setErrors({ ...errors, paymentMethod: false });
                  }}
                >
                  <SelectTrigger
                    id="payment-method"
                    aria-invalid={errors.paymentMethod}
                    className="w-full text-base md:text-sm"
                  >
                    <SelectValue placeholder="Selecione o método de pagamento" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="pix">PIX</SelectItem>
                    <SelectItem value="debito">Débito</SelectItem>
                    <SelectItem value="credito">Crédito</SelectItem>
                  </SelectContent>
                </Select>
                {errors.paymentMethod && (
                  <p className="mt-1 text-xs text-red-500">
                    Selecione um método de pagamento.
                  </p>
                )}
              </div>

              {/* MÉTODO */}
              <div className="w-full min-w-0 space-y-2">
                <Label>Método de recebimento</Label>

                <div className="flex w-full gap-3">
                  {(["retirada", "entrega"] as const).map((method) => (
                    <label
                      key={method}
                      className={cn(
                        "flex-1 cursor-pointer rounded-lg border-2 p-3 text-center text-sm font-medium transition-all",
                        formData.deliveryMethod === method
                          ? "border-primary bg-primary/10"
                          : "border-border",
                      )}
                    >
                      <input
                        type="radio"
                        className="sr-only"
                        checked={formData.deliveryMethod === method}
                        onChange={() => {
                          setFormData({
                            ...formData,
                            deliveryMethod: method,
                          });
                          setCepLookupStatus(
                            method === "entrega" && cepDigits.length === 8
                              ? "loading"
                              : "idle",
                          );
                        }}
                      />
                      {method === "retirada" ? "🏠 Retirada" : "🚗 Entrega"}
                    </label>
                  ))}
                </div>
              </div>

              {formData.deliveryMethod === "retirada" && (
                <div className="w-full rounded border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <p className="font-semibold">Endereço para retirada</p>
                  <p className="mt-1">
                    Rua Universitario Meinardo Cabral de Vasconeclos Junior, 20
                  </p>
                </div>
              )}

              {/* ENDEREÇO */}
              <AnimatePresence>
                {formData.deliveryMethod === "entrega" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="w-full min-w-0 overflow-hidden space-y-4 border-t pt-4"
                  >
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      <MapPin size={16} /> Detalhes da Entrega
                    </h3>

                    <div className="w-full min-w-0">
                      <Label htmlFor="address-cep">CEP</Label>
                      <Input
                        id="address-cep"
                        inputMode="numeric"
                        autoComplete="postal-code"
                        value={formData.address_cep}
                        onChange={(e) => {
                          const addressCep = formatCep(e.target.value);
                          setFormData({
                            ...formData,
                            address_cep: addressCep,
                            address_rua: "",
                            address_bairro: "",
                          });
                          if (addressCep !== formData.address_cep) {
                            setCepLookupStatus(
                              addressCep.replace(/\D/g, "").length === 8
                                ? "loading"
                                : "idle",
                            );
                          }
                          setErrors({
                            ...errors,
                            address_rua: false,
                            address_bairro: false,
                          });
                        }}
                        placeholder="00000-000"
                        maxLength={9}
                      />
                      {cepLookupStatus === "loading" && (
                        <p
                          className="mt-1 text-xs text-muted-foreground"
                          role="status"
                        >
                          Consultando CEP...
                        </p>
                      )}
                      {cepLookupStatus === "not-found" && (
                        <p className="mt-1 text-xs text-red-500" role="alert">
                          Não encontramos esse CEP. Preencha rua e bairro
                          manualmente.
                        </p>
                      )}
                      {cepLookupStatus === "unavailable" && (
                        <p className="mt-1 text-xs text-red-500" role="alert">
                          Não conseguimos buscar esse CEP agora. Preencha rua e
                          bairro manualmente. Se precisar,{" "}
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
                    </div>

                    {/* RUA - CAMPO OBRIGATÓRIO */}
                    <div className="w-full min-w-0">
                      <Label>Rua *</Label>
                      <Input
                        value={formData.address_rua}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            address_rua: e.target.value,
                          })
                        }
                        placeholder="Ex: Rua das Flores"
                        autoComplete="address-line1"
                        aria-invalid={errors.address_rua}
                      />
                      {errors.address_rua && (
                        <p className="text-red-500 text-xs mt-1">
                          Rua é obrigatória
                        </p>
                      )}
                    </div>

                    {/* BAIRRO - CAMPO OBRIGATÓRIO */}
                    <div className="w-full min-w-0">
                      <Label>Bairro *</Label>
                      <Input
                        value={formData.address_bairro}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            address_bairro: e.target.value,
                          })
                        }
                        placeholder="Ex: Centro"
                        aria-invalid={errors.address_bairro}
                      />
                      {errors.address_bairro && (
                        <p className="text-red-500 text-xs mt-1">
                          Bairro é obrigatório
                        </p>
                      )}
                    </div>

                    {/* NÚMERO - CAMPO OBRIGATÓRIO */}
                    <div className="w-full min-w-0">
                      <Label>Número *</Label>
                      <Input
                        value={formData.address_numero}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            address_numero: e.target.value,
                          })
                        }
                        placeholder="Ex: 123"
                        aria-invalid={errors.address_numero}
                      />
                      {errors.address_numero && (
                        <p className="text-red-500 text-xs mt-1">
                          Número é obrigatório
                        </p>
                      )}
                    </div>

                    {/* COMPLEMENTO - OPCIONAL */}
                    <div className="w-full min-w-0">
                      <Label>Complemento (Opcional)</Label>
                      <Input
                        value={formData.address_complemento}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            address_complemento: e.target.value,
                          })
                        }
                        placeholder="Ex: Apto 42, Bloco B"
                      />
                    </div>

                    {/* PONTO DE REFERÊNCIA - OPCIONAL */}
                    <div className="w-full min-w-0">
                      <Label>Ponto de Referência (Opcional)</Label>
                      <Textarea
                        value={formData.address_referencia}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            address_referencia: e.target.value,
                          })
                        }
                        placeholder="Ex: Próximo ao supermercado..."
                        rows={3}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="w-full bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-xl text-sm space-y-1">
                <p className="font-semibold">⏳ Atenção</p>
                <p>
                  Trabalhamos com pedidos sob encomenda e precisamos de no
                  mínimo <strong>4 dias de antecedência</strong> para produção.
                  Agende com até 2 meses de antecedência.
                </p>
                {formData.deliveryMethod === "entrega" && (
                  <p>
                    A entrega é realizada por aplicativo de transporte, como Uber
                    ou 99Pop. O valor da corrida não está incluído no pedido e
                    deve ser pago pelo cliente diretamente ao motorista no dia da
                    entrega.
                  </p>
                )}
                <p>
                  Isso garante mais qualidade, organização e uma melhor
                  experiência para você.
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
          </motion.div>
        </div>

        <motion.div
          layout="position"
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
          className="relative z-30 w-full shrink-0 border-t border-border bg-background py-4 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] md:flex md:min-h-[97px] md:items-center"
        >
          <div className="mx-auto flex w-full max-w-7xl justify-end px-5 md:px-4 lg:px-10">
            <Button
              type="button"
              onClick={handleContinue}
              disabled={submitting}
              data-loading-managed={submitting ? "true" : undefined}
              className="w-full md:w-auto"
            >
              {submitting ? (
                <>
                  <Loader2
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  Carregando...
                </>
              ) : (
                "Prosseguir"
              )}
            </Button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
