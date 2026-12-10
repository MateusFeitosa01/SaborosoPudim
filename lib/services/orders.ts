import { apiFetch } from "@/lib/api";
import type { CartItem } from "@/components/contexts/cartContext";
import { getProducts } from "@/lib/services/products";

export interface CreateOrderInput {
  name: string;
  email: string;
  whatsapp: string;
  delivery_date: string;
  delivery_method: "entrega" | "retirada";
  address_cep?: string | null;
  address_rua?: string | null;
  address_bairro?: string | null;
  address_numero?: string | null;
  address_complemento?: string | null;
  address_referencia?: string | null;
}

export interface CreateOrderItem {
  productId: string | number;
  sizeId: string | number;
  quantity: number;
}

export async function resolveOrderItems(
  items: CartItem[],
): Promise<CreateOrderItem[]> {
  const products = await getProducts();

  return items.map((item) => {
    const product =
      products.find(
        (candidate) => String(candidate.id) === String(item.productId),
      ) ?? products.find((candidate) => candidate.name === item.productName);
    const size =
      product?.sizes.find(
        (candidate) => String(candidate.id) === String(item.sizeId),
      ) ??
      product?.sizes.find((candidate) => candidate.label === item.size);

    if (!product || !size) {
      throw new Error(
        `O item "${item.productName} (${item.size})" não está mais disponível. Atualize o carrinho e tente novamente.`,
      );
    }

    return {
      productId: product.id,
      sizeId: size.id,
      quantity: item.quantity,
    };
  });
}

export interface CepAddress {
  logradouro: string;
  bairro: string;
}

export interface TrackedOrderItem {
  product_name: string;
  size: string;
  quantity: number;
  price: string | number;
  subtotal: string | number;
}

export interface OrderStatusHistoryEntry {
  status: string;
  created_at: string;
}

export interface TrackedOrder {
  tracking_code: string;
  status: string;
  delivery_method: "entrega" | "retirada";
  delivery_date: string;
  delivery_fee: string | number;
  total: string | number;
  items: TrackedOrderItem[];
  status_history: OrderStatusHistoryEntry[];
  created_at: string;
  updated_at: string;
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  pendente: "Pendente",
  confirmado: "Confirmado",
  preparando: "Preparando",
  pronto: "Pronto",
  saiu_entrega: "Saiu para entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export function getOrderStatusLabel(status: string) {
  return ORDER_STATUS_LABELS[status] ?? status.replaceAll("_", " ");
}

export async function lookupAddressByCep(
  cep: string,
  signal?: AbortSignal,
): Promise<CepAddress> {
  const data = await apiFetch(
    `/api/orders/orders/cep/?cep=${encodeURIComponent(cep)}`,
    { signal },
  );

  if (
    !isRecord(data) ||
    typeof data.logradouro !== "string" ||
    typeof data.bairro !== "string"
  ) {
    throw new Error("A API retornou um endereço em formato inválido.");
  }

  return { logradouro: data.logradouro, bairro: data.bairro };
}

export async function createOrder(
  orderData: CreateOrderInput,
  items: CreateOrderItem[],
): Promise<{ id: string; trackingCode: string }> {
  const payload = {
    customer_name: orderData.name,
    customer_email: orderData.email,
    customer_whatsapp: orderData.whatsapp,
    delivery_date: orderData.delivery_date,
    delivery_method: orderData.delivery_method,
    address_cep: orderData.address_cep || null,
    address_rua: orderData.address_rua || null,
    address_bairro: orderData.address_bairro || null,
    address_numero: orderData.address_numero || null,
    ...(orderData.address_complemento?.trim()
      ? { address_complemento: orderData.address_complemento.trim() }
      : {}),
    ...(orderData.address_referencia?.trim()
      ? { address_referencia: orderData.address_referencia.trim() }
      : {}),
    items: items.map((item) => ({
      product_id: Number(item.productId),
      size_id: Number(item.sizeId),
      quantity: item.quantity,
    })),
  };
  const data = await apiFetch("/api/orders/orders/", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (
    !isRecord(data) ||
    (typeof data.id !== "string" && typeof data.id !== "number") ||
    typeof data.tracking_code !== "string" ||
    !/^[a-zA-Z0-9]{6}$/.test(data.tracking_code)
  ) {
    throw new Error("A API retornou dados inválidos para o pedido criado.");
  }

  return { id: String(data.id), trackingCode: data.tracking_code };
}

export async function getOrderByTrackingCode(
  code: string,
  signal?: AbortSignal,
): Promise<TrackedOrder> {
  const data = await apiFetch(
    `/api/orders/orders/track/?code=${encodeURIComponent(code)}`,
    { signal },
  );

  if (!isTrackedOrder(data)) {
    throw new Error("A API retornou os dados do pedido em formato inválido.");
  }

  return data;
}

function isTrackedOrder(data: unknown): data is TrackedOrder {
  return (
    isRecord(data) &&
    typeof data.tracking_code === "string" &&
    typeof data.status === "string" &&
    (data.delivery_method === "entrega" || data.delivery_method === "retirada") &&
    typeof data.delivery_date === "string" &&
    isAmount(data.delivery_fee) &&
    isAmount(data.total) &&
    Array.isArray(data.items) &&
    data.items.every(isTrackedOrderItem) &&
    Array.isArray(data.status_history) &&
    data.status_history.every(isOrderStatusHistoryEntry) &&
    typeof data.created_at === "string" &&
    typeof data.updated_at === "string"
  );
}

function isTrackedOrderItem(item: unknown): item is TrackedOrderItem {
  return (
    isRecord(item) &&
    typeof item.product_name === "string" &&
    typeof item.size === "string" &&
    typeof item.quantity === "number" &&
    isAmount(item.price) &&
    isAmount(item.subtotal)
  );
}

function isOrderStatusHistoryEntry(
  entry: unknown,
): entry is OrderStatusHistoryEntry {
  return (
    isRecord(entry) &&
    typeof entry.status === "string" &&
    typeof entry.created_at === "string"
  );
}

function isAmount(value: unknown): value is string | number {
  return (
    (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) ||
    (typeof value === "number" && Number.isFinite(value))
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
