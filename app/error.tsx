"use client";

import { useEffect } from "react";
import ErrorFallback from "@/components/ErrorFallback";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("Erro inesperado na página:", error);
    }
  }, [error]);

  return <ErrorFallback onRetry={reset} />;
}
