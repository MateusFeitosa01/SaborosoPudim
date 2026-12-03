"use client";

export const dynamic = "force-dynamic";

import Header from "@/components/Header";
import { useCart, type PaymentMethod } from "@/components/contexts/cartContext";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { CheckCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: "PIX",
  debito: "Débito",
  credito: "Crédito",
};

export default function Confirmacao() {
  const { lastOrder } = useCart();
  const router = useRouter();

  useEffect(() => {
    if (!lastOrder) {
      router.replace("/");
    }
  }, [lastOrder, router]);

  if (!lastOrder) return null;

  const orderCode = lastOrder.orderCode || "SEM-CODIGO";
  const paymentMethod: PaymentMethod = lastOrder.paymentMethod ?? "pix";
  const paymentLabel = PAYMENT_METHOD_LABELS[paymentMethod];

  const itemsList = lastOrder.items
    .map(
      (item) =>
        `  • ${item.productName} (${item.size}) x${item.quantity} - R$ ${(
          item.price * item.quantity
        ).toFixed(2)}`,
    )
    .join("\n");

  // 🔥 MENSAGEM DO WHATSAPP
  const message = [
    "Olá! Seguem os dados do meu pedido:",
    "",
    `*Código do pedido:* #${orderCode}`,
    `*Método de pagamento:* ${paymentLabel}`,
    "*Itens do pedido:*",
    itemsList,
    `*Valor do pedido:* R$ ${lastOrder.total.toFixed(2)}`,
    ...(paymentMethod === "pix"
      ? ["", "Segue o comprovante do PIX em anexo."]
      : []),
  ].join("\n");

  const encodedMessage = encodeURIComponent(message);

  // ⚠️ COLOQUE SEU NÚMERO AQUI (55 + DDD + número)
  const phone = "5583999883708";

  const whatsappUrl = `https://wa.me/${phone}?text=${encodedMessage}`;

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
              {/* 🔥 HEADER */}
              <div className="mb-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 200,
                    damping: 12,
                  }}
                >
                  <CheckCircle className="h-10 w-10 text-green-500 mx-auto mb-4" />
                </motion.div>

                <h1 className="text-4xl font-bold mb-4">
                  Pedido Feito Com Sucesso!
                </h1>

                {/* 🔥 ID DO PEDIDO */}
                <p className="text-lg font-semibold text-primary mb-2">
                  Código Pedido #{orderCode}
                </p>

                <p className="text-muted-foreground">
                  Obrigado por escolher a Saboroso Pudim!
                </p>
              </div>

              {/* 🔥 RESUMO */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-card p-6 rounded-lg shadow-sm mb-8 text-left"
              >
                <h2 className="text-xl font-semibold mb-4">Resumo do pedido</h2>

                <div className="space-y-3">
                  {lastOrder.items.map((item) => (
                    <div
                      key={`${item.productId}-${item.size}`}
                      className="flex justify-between"
                    >
                      <div>
                        <p>{item.productName}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.size} x {item.quantity}
                        </p>
                      </div>

                      <p>R$ {(item.price * item.quantity).toFixed(2)}</p>
                    </div>
                  ))}
                </div>

                <div className="border-t mt-4 pt-4 flex justify-between font-semibold">
                  <span>Total</span>
                  <span>R$ {lastOrder.total.toFixed(2)}</span>
                </div>
              </motion.div>

              {/* 🔥 WHATSAPP */}
              <div className="mb-6 rounded bg-blue-50 p-4">
                <p>
                  {paymentMethod === "pix"
                    ? "📱 Clique no botão abaixo e envie o comprovante do Pix junto com o código do seu pedido para agilizar a confirmação."
                    : "📱 Clique no botão abaixo e envie os detalhes do seu pedido pelo WhatsApp para agilizar a confirmação."}
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="relative z-30 w-full shrink-0 border-t border-border bg-background py-4 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] md:flex md:min-h-[97px] md:items-center">
          <div className="mx-auto flex w-full max-w-7xl justify-end px-5 md:px-4 lg:px-10">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full md:w-auto"
            >
              <Button className="w-full md:w-auto">Enviar para WhatsApp</Button>
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
