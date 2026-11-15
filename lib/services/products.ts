import { apiFetch, mediaUrl, unwrapList } from "@/lib/api";

export interface ProductSize { id?: string | number; label: string; price: number; is_active?: boolean }
export interface Product { id: string; name: string; description: string; image: string; is_active?: boolean; is_weekly?: boolean; is_best_seller?: boolean; weekly_order_count?: number; sizes: ProductSize[] }

const PRODUCT_CACHE_DURATION_MS = 5 * 60 * 1000;
let cachedProducts: { data: Product[]; cachedAt: number } | null = null;
let productsRequest: Promise<Product[]> | null = null;

export function getCachedProducts(): Product[] | null {
  if (!cachedProducts || Date.now() - cachedProducts.cachedAt >= PRODUCT_CACHE_DURATION_MS) {
    return null;
  }

  return cachedProducts.data;
}

export async function getProducts(): Promise<Product[]> {
  const cached = getCachedProducts();
  if (cached) return cached;
  if (productsRequest) return productsRequest;

  const request = fetchProducts();
  productsRequest = request;

  try {
    const products = await request;
    cachedProducts = { data: products, cachedAt: Date.now() };
    return products;
  } finally {
    if (productsRequest === request) productsRequest = null;
  }
}

async function fetchProducts(): Promise<Product[]> {
  const data = await apiFetch("/api/products/products/");
  return unwrapList<unknown>(data).flatMap((item): Product[] => {
    const product = asRecord(item);
    if (!product || !isId(product.id) || typeof product.name !== "string" || !Array.isArray(product.sizes)) {
      throw new Error("A API retornou um produto em formato inválido.");
    }

    if (product.is_active === false) return [];

    return [{
      id: String(product.id),
      name: product.name,
      description: typeof product.description === "string" ? product.description : "",
      image: mediaUrl(typeof product.image === "string" ? product.image : typeof product.image_url === "string" ? product.image_url : null),
      is_active: typeof product.is_active === "boolean" ? product.is_active : undefined,
      is_weekly: typeof product.is_weekly === "boolean" ? product.is_weekly : undefined,
      is_best_seller: typeof product.is_best_seller === "boolean" ? product.is_best_seller : undefined,
      weekly_order_count: typeof product.weekly_order_count === "number" ? product.weekly_order_count : undefined,
      sizes: product.sizes
        .map(parseProductSize)
        .filter((size) => size.is_active !== false),
    }];
  });
}

function invalidateProductsCache() {
  cachedProducts = null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function isId(value: unknown): value is string | number {
  return typeof value === "string" || typeof value === "number";
}

function parseProductSize(value: unknown): ProductSize {
  const size = asRecord(value);
  const price = size ? Number(size.price) : NaN;
  if (!size || !isId(size.id) || typeof size.label !== "string" || !Number.isFinite(price)) {
    throw new Error("A API retornou um tamanho de produto em formato inválido.");
  }

  return {
    id: String(size.id),
    label: size.label,
    price,
    is_active: typeof size.is_active === "boolean" ? size.is_active : undefined,
  };
}

export interface ProductPayload {
  name: string; description: string; image?: string; imageFile?: File | null; is_active?: boolean; is_weekly?: boolean;
  sizes: { id?: string | number; label: string; price: number; is_active?: boolean }[];
}

export async function createProduct(product: ProductPayload) {
  const formData = new FormData();
  formData.append("name", product.name); formData.append("description", product.description);
  formData.append("is_active", String(product.is_active ?? true));
  formData.append("is_weekly", String(product.is_weekly ?? false));
  if (product.imageFile) formData.append("image", product.imageFile);
  formData.append("sizes", JSON.stringify(product.sizes.map(({ label, price, is_active }) => ({ label, price, is_active: is_active ?? true }))));
  const data = await apiFetch("/api/products/products/", { method: "POST", body: formData }, true);
  invalidateProductsCache();
  return data;
}

export async function updateProduct(id: string, product: ProductPayload) {
  const formData = new FormData();
  formData.append("name", product.name); formData.append("description", product.description);
  formData.append("is_active", String(product.is_active ?? true));
  formData.append("is_weekly", String(product.is_weekly ?? false));
  if (product.imageFile) formData.append("image", product.imageFile);
  formData.append("sizes", JSON.stringify(product.sizes.map(({ id, label, price, is_active }) => ({ ...(id ? { id } : {}), label, price, is_active: is_active ?? true }))));
  const data = await apiFetch(`/api/products/products/${id}/`, { method: "PATCH", body: formData }, true);
  invalidateProductsCache();
  return data;
}

export async function deleteProduct(id: string) {
  const data = await apiFetch(`/api/products/products/${id}/`, { method: "DELETE" }, true);
  invalidateProductsCache();
  return data;
}
