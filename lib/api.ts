export const DJANGO_BASE_URL = (() => {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_API_URL || "https://back-saboroso-pudim.onrender.com");
    url.pathname = url.pathname.replace(/\/api\/?$/, "").replace(/\/$/, "") || "/";
    return `${url.origin}${url.pathname === "/" ? "" : url.pathname}`;
  } catch {
    return "https://back-saboroso-pudim.onrender.com";
  }
})();

export interface ApiError extends Error {
  status?: number;
  data?: unknown;
}

export function getApiErrorMessage(error?: unknown) {
  if (error instanceof Error) {
    if ("status" in error && typeof error.status === "number" && error.status >= 500) {
      return "Não foi possível concluir sua solicitação agora. Tente novamente em alguns instantes.";
    }

    if ("data" in error && error.data && typeof error.data === "object") {
      const message = getResponseErrorMessage(error.data);
      if (
        message !== "Erro na comunicação com o servidor." &&
        !/\bapi\b/i.test(message)
      ) {
        return message;
      }
    }

    if ("status" in error && typeof error.status === "number") {
      return "Não foi possível processar sua solicitação. Confira os dados e tente novamente.";
    }

    if (
      ["Failed to fetch", "Load failed", "NetworkError when attempting to fetch resource."].includes(
        error.message
      )
    ) {
      return "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";
    }

    if (error.message.trim() && !/\bapi\b/i.test(error.message)) {
      return error.message;
    }
  }

  return "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";
}

let accessTokenMemory: string | null = null;
let refreshTokenMemory: string | null = null;

export function getAccessToken() {
  return accessTokenMemory;
}

export function setTokens(access: string, refresh?: string) {
  accessTokenMemory = access;
  if (refresh) refreshTokenMemory = refresh;
}

export function getRefreshToken() {
  return refreshTokenMemory;
}

export function clearTokens() {
  accessTokenMemory = null;
  refreshTokenMemory = null;
}

export async function apiFetch(path: string, options: RequestInit = {}, authenticated = false) {
  const headers = new Headers(options.headers);
  if (authenticated) {
    const token = getAccessToken();
    if (token) headers.set("Authorization", "Bearer " + token);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, { ...options, headers });
  const contentType = response.headers.get("content-type") || "";
  const body = await response.text();
  let data: unknown = body;
  if (contentType.includes("application/json") && body) {
    try {
      data = JSON.parse(body);
    } catch {
      data = body;
    }
  }

  if (!response.ok) {
    const message = getResponseErrorMessage(data);
    const error = new Error(message) as ApiError;
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

function getResponseErrorMessage(data: unknown) {
  if (typeof data === "string" && data.trim()) return data;
  if (data && typeof data === "object") {
    const fields = Object.entries(data);
    const detail = fields.find(([key]) => key === "detail")?.[1];
    if (typeof detail === "string") return detail;

    const messages = collectResponseErrors(data);
    if (messages.length) return messages.join(" ");
  }

  return "Erro na comunicação com o servidor.";
}

function collectResponseErrors(data: unknown, field = ""): string[] {
  if (typeof data === "string") return [field ? `${field}: ${data}` : data];
  if (Array.isArray(data)) {
    return data.flatMap((entry) => collectResponseErrors(entry, field));
  }
  if (data && typeof data === "object") {
    return Object.entries(data).flatMap(([key, value]) =>
      collectResponseErrors(value, field ? `${field}.${key}` : key),
    );
  }
  return [];
}

export function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && "results" in data && Array.isArray(data.results)) {
    return data.results;
  }
  throw new Error("A API retornou uma lista em formato inválido.");
}

export function mediaUrl(path?: string | null) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${DJANGO_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
