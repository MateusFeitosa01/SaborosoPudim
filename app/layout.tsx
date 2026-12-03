import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";

import { CartProvider } from "@/components/contexts/cartContext";
import { LoadingProvider } from "@/components/contexts/loadingContext";
import { LoadingOverlay } from "@/components/LoadingOverlay";
import { SplashScreen } from "@/components/SplashScreen";
import { TooltipProvider } from "@/components/ui/tooltip";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Saboroso Pudim",
  description: "Pudins gourmets deliciosos",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${poppins.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.getItem("hasVisitedSaborosoPudim")) {
                  document.documentElement.classList.add("skip-splash");
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <TooltipProvider>
          <LoadingProvider>
            <CartProvider>
              <SplashScreen>{children}</SplashScreen>
            </CartProvider>
            <LoadingOverlay />
          </LoadingProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}