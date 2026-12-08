"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";

export function SplashScreen({ children }: { children: React.ReactNode }) {
  // Inicia como true para cobrir a página desde o primeiro milissegundo (SSR)
  const [showSplash, setShowSplash] = useState(true);

  const unlockScroll = () => {
    document.documentElement.classList.add("splash-finished");
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
  };

  useEffect(() => {
    let cancelled = false;
    const hasVisited = localStorage.getItem("hasVisitedSaborosoPudim");

    // Se já visitou anteriormente, desmonta imediatamente e libera o scroll
    if (hasVisited) {
      unlockScroll();
      queueMicrotask(() => {
        if (!cancelled) {
          setShowSplash(false);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    localStorage.setItem("hasVisitedSaborosoPudim", "true");

    document.documentElement.classList.remove("splash-finished");
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <AnimatePresence onExitComplete={unlockScroll}>
        {showSplash && (
          <motion.div
            id="saboroso-splash"
            key="splash-screen"
            initial={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{
              duration: 0.85,
              ease: [0.76, 0, 0.24, 1],
            }}
            className="fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col items-center justify-center bg-[#FFFDF9] px-6 select-none"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(184,105,4,0.08)_0%,transparent_65%)]"
            />

            <motion.div
              initial={{ scale: 0.92, opacity: 1 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                duration: 0.65,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="relative z-10 flex flex-col items-center"
            >
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{
                  duration: 2.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="relative flex items-center justify-center rounded-full shadow-[0_20px_50px_rgba(184,105,4,0.22)]"
              >
                <Image
                  src="/logo.webp"
                  alt="Saboroso Pudim"
                  width={0}
                  height={0}
                  sizes="(max-width: 640px) 160px, (max-width: 1024px) 208px, 240px"
                  priority
                  className="h-40 w-40 object-contain sm:h-52 sm:w-52 lg:h-60 lg:w-60"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="mt-6 flex flex-col items-center text-center sm:mt-8"
              >
                <span className="font-[family-name:var(--font-poppins)] text-xs font-semibold tracking-[0.28em] text-[#B86904] uppercase sm:text-sm">
                  Artesanal &amp; Irresistível
                </span>

                <div className="mt-4 h-1 w-28 overflow-hidden rounded-full bg-[#B86904]/15 sm:w-36">
                  <motion.div
                    initial={{ x: "-100%" }}
                    animate={{ x: "0%" }}
                    transition={{ duration: 2.1, ease: "easeInOut" }}
                    className="h-full w-full rounded-full bg-[#B86904]"
                  />
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {children}
    </>
  );
}