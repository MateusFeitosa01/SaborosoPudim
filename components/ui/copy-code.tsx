import { useEffect, useState } from "react";

export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [progress, setProgress] = useState(0);
  const duration = 4000;

  useEffect(() => {
    if (copied) {
      // Delay showing confirmation to allow blur-out animation
      const showTimer = setTimeout(() => {
        setShowConfirmation(true);
      }, 400);

      const startTime = Date.now();

      const interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const newProgress = Math.min((elapsed / duration) * 100, 100);
        setProgress(newProgress);

        if (elapsed >= duration) {
          clearInterval(interval);
          setShowConfirmation(false);
          setTimeout(() => {
            setCopied(false);
            setProgress(0);
          }, 400);
        }
      }, 16);

      return () => {
        clearInterval(interval);
        clearTimeout(showTimer);
      };
    }
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback for when Clipboard API is blocked
      const textArea = document.createElement("textarea");
      textArea.value = code;
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      textArea.style.top = "-9999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
    }
    setCopied(true);
  };

  return (
    <div className="flex w-full items-center justify-center">
      <div className="relative flex h-16 w-full max-w-md items-center justify-center overflow-hidden rounded-full bg-gray-100 px-3 py-3 dark:bg-[#1f1f1e]">
        {/* Progress background */}
        <div
          className="absolute left-0 top-0 bottom-0 bg-gray-200 dark:bg-[#2a2a29]"
          style={{
            width: `${progress}%`,
            opacity: copied ? 1 : 0,
            transition: "opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        />

        {/* Original content - code and button */}
        <div
          className="absolute inset-0 flex items-center justify-between gap-2 pl-4 pr-2"
          style={{
            opacity: copied ? 0 : 1,
            filter: copied ? "blur(12px)" : "blur(0px)",
            transform: copied ? "scale(0.92)" : "scale(1)",
            transition: "all 0.5s cubic-bezier(0.4, 0, 0.2, 1)",
            pointerEvents: copied ? "none" : "auto",
            zIndex: copied ? 0 : 20,
          }}
        >
          <span className="min-w-0 flex-1 select-all truncate text-xs font-medium tracking-wide text-gray-500 dark:text-[#a0a09f]">
            {code}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="shrink-0 cursor-pointer select-none rounded-full bg-white px-5 py-2 text-sm font-medium text-gray-700 shadow-sm transition-all duration-300 hover:bg-gray-50 hover:shadow-md active:scale-95 dark:bg-[#2a2a29] dark:text-[#e5e5e4] dark:shadow-black/30 dark:hover:bg-[#353534] dark:hover:shadow-black/50"
          >
            Copiar PIX
          </button>
        </div>

        {/* Confirmation content - Code Copied! */}
        <div
          className="relative flex items-center gap-3"
          style={{
            opacity: showConfirmation ? 1 : 0,
            filter: showConfirmation ? "blur(0px)" : "blur(12px)",
            transform: showConfirmation ? "scale(1)" : "scale(1.08)",
            transition: "all 0.8s cubic-bezier(0.4, 0, 0.2, 1)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        >
          <div className="w-7 h-7 bg-gray-800 dark:bg-[#e5e5e4] rounded-full flex items-center justify-center">
            <svg
              className="w-4 h-4 text-white dark:text-[#141413]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={3}
                d="M5 13l4 4L19 7"
                style={{
                  strokeDasharray: 24,
                  strokeDashoffset: showConfirmation ? 0 : 24,
                  transition:
                    "stroke-dashoffset 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.3s",
                }}
              />
            </svg>
          </div>
          <span className="text-lg font-semibold text-gray-800 dark:text-[#e5e5e4]">
            PIX copiado!
          </span>
        </div>
      </div>
    </div>
  );
}
