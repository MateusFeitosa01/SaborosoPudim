"use client";

export const dynamic = "force-dynamic";

import Header from "@/components/Header";
import { useCart } from "@/components/contexts/cartContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { lookupAddressByCep } from "@/lib/services/orders";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Calendar, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { useLoadingRouter } from "@/components/contexts/loadingContext";
import { useEffect, useState } from "react";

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
  const [cepLookupStatus, setCepLookupStatus] = useState<
    "idle" | "loading" | "not-found" | "unavailable"
  >("idle");

  const { items, setCheckoutData, checkoutData, hydrated } = useCart();

  const [formData, setFormData] = useState({
    name: checkoutData?.name || "",
    email: checkoutData?.email || "",
    whatsapp: checkoutData?.whatsapp || "",
    deliveryDate: checkoutData?.deliveryDate
      ? checkoutData.deliveryDate.toISOString().split("T")[0]
      : "",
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
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const minDate = new Date(today);
  minDate.setDate(minDate.getDate() + 2);
  const maxDate = addMonthsClamped(today, 2);

  useEffect(() => {
    if (hydrated && items.length === 0) {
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

  if (!hydrated || items.length === 0) return null;

  function handleContinue() {
    const deliveryDateIsValid =
      formData.deliveryDate >= formatDateForInput(minDate) &&
      formData.deliveryDate <= formatDateForInput(maxDate);
    const newErrors = {
      name: !formData.name.trim(),
      email: !formData.email.trim(),
      whatsapp: !formData.whatsapp.trim(),
      deliveryDate: !deliveryDateIsValid,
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

    setCheckoutData({
      name: formData.name,
      email: formData.email,

      // 🔥 SALVAR SÓ NÚMEROS NO BANCO (boa prática)
      whatsapp: formData.whatsapp.replace(/\D/g, ""),

      deliveryDate: new Date(formData.deliveryDate),
      deliveryMethod: formData.deliveryMethod as "entrega" | "retirada",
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
    });

    router.push("/checkout/pagamento");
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

            <div className="space-y-4 rounded-xl border bg-card p-6">
              {/* NOME */}
              <div>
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
              <div>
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
              <div>
                <Label className="flex items-center gap-2">
                  <Phone size={16} /> WhatsApp
                </Label>

                <Input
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
              <div>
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
                    Selecione uma data entre {formatDateForInput(minDate)} e{" "}
                    {formatDateForInput(maxDate)}.
                  </p>
                )}
              </div>

              {/* MÉTODO */}
              <div className="space-y-2">
                <Label>Método de recebimento</Label>

                <div className="flex gap-3">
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

              {/* ENDEREÇO */}
              <AnimatePresence>
                {formData.deliveryMethod === "entrega" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden space-y-4 border-t pt-4"
                  >
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      <MapPin size={16} /> Detalhes da Entrega
                    </h3>

                    <div>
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
                          CEP não localizado. Preencha rua e bairro manualmente.
                        </p>
                      )}
                      {cepLookupStatus === "unavailable" && (
                        <p className="mt-1 text-xs text-red-500" role="alert">
                          Não foi possível consultar o CEP. Preencha rua e
                          bairro manualmente.
                        </p>
                      )}
                    </div>

                    {/* RUA - CAMPO OBRIGATÓRIO */}
                    <div>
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
                    <div>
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
                    <div>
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
                    <div>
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
                    <div>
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
              <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-xl text-sm space-y-1">
                <p className="font-semibold">⏳ Atenção</p>
                <p>
                  Trabalhamos com pedidos sob encomenda e precisamos de no
                  mínimo <strong>2 dias de antecedência</strong> para produção.
                  Agende com até 2 meses de antecedência.
                </p>
                <p>
                  Isso garante mais qualidade, organização e uma melhor
                  experiência para você.
                </p>
              </div>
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
              className="w-full md:w-auto"
            >
              Prosseguir para pagamento
            </Button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
