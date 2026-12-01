import { apiFetch } from "@/lib/api";

interface CreateOrderInput {
  name: string; email: string; whatsapp: string; delivery_date: string;
  delivery_method: "entrega" | "retirada"; address_cep?: string | null;
  address_rua?: string | null;
  address_bairro?: string | null; address_numero?: string | null;
  address_complemento?: string | null; address_referencia?: string | null;
}

export interface CepAddress {
  logradouro: string;
  bairro: string;
}

export async function lookupAddressByCep(
  cep: string,
  signal?: AbortSignal
): Promise<CepAddress> {
  const data = await apiFetch(
    `/api/orders/orders/cep/?cep=${encodeURIComponent(cep)}`,
    { signal }
  );

  if (
    !data ||
    typeof data !== "object" ||
    !("logradouro" in data) ||
    typeof data.logradouro !== "string" ||
    !("bairro" in data) ||
    typeof data.bairro !== "string"
  ) {
    throw new Error("A API retornou um endereço em formato inválido.");
  }

  return { logradouro: data.logradouro, bairro: data.bairro };
}

export async function createOrder(orderData: CreateOrderInput, items: { productId: string | number; sizeId: string | number; quantity: number }[]): Promise<{ id: string }> {
  const payload = {
    customer_name: orderData.name, customer_email: orderData.email, customer_whatsapp: orderData.whatsapp,
    delivery_date: orderData.delivery_date, delivery_method: orderData.delivery_method,
    address_cep: orderData.address_cep || null,
    address_rua: orderData.address_rua || null, address_bairro: orderData.address_bairro || null,
    address_numero: orderData.address_numero || null,
    ...(orderData.address_complemento?.trim()
      ? { address_complemento: orderData.address_complemento.trim() }
      : {}),
    ...(orderData.address_referencia?.trim()
      ? { address_referencia: orderData.address_referencia.trim() }
      : {}),
    items: items.map((item) => ({ product_id: Number(item.productId), size_id: Number(item.sizeId), quantity: item.quantity })),
  };
  const data = await apiFetch("/api/orders/orders/", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (!data || typeof data !== "object" || !("id" in data)) {
    throw new Error("O servidor não retornou o identificador do pedido.");
  }

  const { id } = data;
  if (typeof id !== "string" && typeof id !== "number") {
    throw new Error("O servidor retornou um identificador de pedido inválido.");
  }

  return { id: String(id) };
}
