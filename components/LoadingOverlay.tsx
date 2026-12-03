"use client";

import { Loader2 } from "lucide-react";
import { useLoading } from "./contexts/loadingContext";

export function LoadingOverlay() {
  const { isOverlayVisible } = useLoading();

  if (!isOverlayVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Carregando"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-white/70 backdrop-blur-[2px]"
    >
      <Loader2
        className="h-6 w-6 animate-spin text-[rgb(75,40,27)]"
        aria-hidden="true"
      />
    </div>
  );
}
