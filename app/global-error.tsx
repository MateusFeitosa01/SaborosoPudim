"use client";

import { useEffect } from "react";
import ErrorFallback from "@/components/ErrorFallback";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("Erro inesperado no aplicativo:", error);
    }
  }, [error]);

  return (
    <html lang="pt-BR">
      <body>
        <ErrorFallback onRetry={reset} />
      </body>
    </html>
  );
}
