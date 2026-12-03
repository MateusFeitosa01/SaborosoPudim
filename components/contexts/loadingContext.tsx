"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const OVERLAY_DELAY_MS = 1000;
const SAFETY_TIMEOUT_MS = 30000;
const CLICK_CORRELATION_MS = 150;
const LOADING_TEXT = "Carregando...";

interface SavedTextNode {
  node: Text;
  originalValue: string;
}

interface SavedButtonState {
  target: HTMLElement;
  anchor: HTMLAnchorElement | null;
  wasDisabled: boolean;
  savedTextNodes: SavedTextNode[];
}

interface LoadingContextValue {
  isOverlayVisible: boolean;
  startLoading: (token: string) => void;
  stopLoading: (token: string) => void;
  startNavigation: (buttonElement?: HTMLElement | null) => void;
  stopNavigation: () => void;
}

const LoadingContext = createContext<LoadingContextValue | undefined>(
  undefined,
);

function isBackButton(element: HTMLElement): boolean {
  const normalized = (element.textContent || "")
    .replace(/[←<-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  return normalized === "voltar";
}

function isIgnoredTextNode(node: Text, root: HTMLElement): boolean {
  let parent = node.parentElement;

  while (parent && parent !== root) {
    if (
      parent.getAttribute("aria-hidden") === "true" ||
      parent.hasAttribute("data-loading-ignore")
    ) {
      return true;
    }

    const className =
      typeof parent.className === "string" ? parent.className : "";
    if (/\babsolute\b/.test(className)) {
      return true;
    }

    parent = parent.parentElement;
  }

  return false;
}

function hasResponsiveDisplayClass(node: Text, root: HTMLElement): boolean {
  let parent = node.parentElement;

  while (parent && parent !== root) {
    const className =
      typeof parent.className === "string" ? parent.className : "";
    if (
      /\b(?:sm|md|lg|xl|2xl):(?:hidden|inline|inline-block|block|flex|inline-flex)\b/.test(
        className,
      )
    ) {
      return true;
    }
    parent = parent.parentElement;
  }

  return false;
}

function collectEditableTextNodes(root: HTMLElement): Text[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let current = walker.nextNode();

  while (current) {
    if (
      current instanceof Text &&
      current.nodeValue &&
      current.nodeValue.trim().length > 0 &&
      !isIgnoredTextNode(current, root)
    ) {
      textNodes.push(current);
    }
    current = walker.nextNode();
  }

  return textNodes;
}

function isInternalNavigationAnchor(anchor: HTMLAnchorElement): boolean {
  const rawHref = anchor.getAttribute("href");
  if (!rawHref || rawHref.startsWith("#")) return false;
  if (anchor.hasAttribute("download")) return false;

  const target = anchor.getAttribute("target");
  if (target && target !== "_self") return false;

  let resolvedUrl: URL;
  try {
    resolvedUrl = new URL(anchor.href, window.location.href);
  } catch {
    return false;
  }

  if (resolvedUrl.protocol !== "http:" && resolvedUrl.protocol !== "https:") {
    return false;
  }

  if (resolvedUrl.origin !== window.location.origin) {
    return false;
  }

  const currentUrl = new URL(window.location.href);
  if (
    resolvedUrl.pathname === currentUrl.pathname &&
    resolvedUrl.search === currentUrl.search
  ) {
    return false;
  }

  return true;
}

function isRscNavigationFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): { isRsc: boolean; isPrefetch: boolean; url: string } {
  let url = "";
  if (typeof input === "string") {
    url = input;
  } else if (input instanceof URL) {
    url = input.toString();
  } else if (input instanceof Request) {
    url = input.url;
  }

  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined),
  );

  const isPrefetch =
    headers.has("Next-Router-Prefetch") ||
    headers.get("Purpose") === "prefetch";
  const isRsc = !isPrefetch && (headers.has("RSC") || url.includes("_rsc="));

  return { isRsc, isPrefetch, url };
}

function RouteChangeWatcher({ onRouteChange }: { onRouteChange: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const prevRouteKeyRef = useRef(routeKey);

  useEffect(() => {
    if (prevRouteKeyRef.current !== routeKey) {
      prevRouteKeyRef.current = routeKey;
      onRouteChange();
    }
  }, [routeKey, onRouteChange]);

  return null;
}

export function LoadingProvider({ children }: { children: React.ReactNode }) {
  const [isOverlayVisible, setIsOverlayVisible] = useState(false);

  const activeTokensRef = useRef<Set<string>>(new Set());
  const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedButtonsRef = useRef<SavedButtonState[]>([]);
  const lastClickedButtonRef = useRef<{
    element: HTMLElement;
    timestamp: number;
  } | null>(null);
  const isNavigatingRef = useRef(false);
  const fetchCounterRef = useRef(0);

  const clearTimers = useCallback(() => {
    if (delayTimerRef.current) {
      clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const restoreLoadingElements = useCallback(() => {
    for (const saved of savedButtonsRef.current) {
      for (const { node, originalValue } of saved.savedTextNodes) {
        if (node.isConnected) {
          node.nodeValue = originalValue;
        }
      }

      if (saved.target.isConnected) {
        saved.target.removeAttribute("data-nav-loading");
        saved.target.removeAttribute("data-nav-pending");
        saved.target.removeAttribute("aria-disabled");
        if (saved.target instanceof HTMLButtonElement) {
          saved.target.disabled = saved.wasDisabled;
        }
      }

      if (saved.anchor && saved.anchor.isConnected) {
        saved.anchor.removeAttribute("data-nav-link-loading");
        saved.anchor.removeAttribute("data-nav-pending");
        saved.anchor.removeAttribute("aria-disabled");
      }
    }

    savedButtonsRef.current = [];
  }, []);

  const clearAllLoading = useCallback(() => {
    activeTokensRef.current.clear();
    isNavigatingRef.current = false;
    lastClickedButtonRef.current = null;
    clearTimers();
    setIsOverlayVisible(false);
    restoreLoadingElements();
  }, [clearTimers, restoreLoadingElements]);

  const startLoading = useCallback(
    (token: string) => {
      const wasEmpty = activeTokensRef.current.size === 0;
      activeTokensRef.current.add(token);

      if (wasEmpty) {
        clearTimers();
        delayTimerRef.current = setTimeout(() => {
          delayTimerRef.current = null;
          if (activeTokensRef.current.size > 0) {
            setIsOverlayVisible(true);
          }
        }, OVERLAY_DELAY_MS);

        safetyTimerRef.current = setTimeout(() => {
          clearAllLoading();
        }, SAFETY_TIMEOUT_MS);
      }
    },
    [clearAllLoading, clearTimers],
  );

  const stopLoading = useCallback(
    (token: string) => {
      activeTokensRef.current.delete(token);

      if (token === "navigation") {
        isNavigatingRef.current = false;
        restoreLoadingElements();
      }

      if (activeTokensRef.current.size === 0) {
        clearTimers();
        setIsOverlayVisible(false);
      }
    },
    [clearTimers, restoreLoadingElements],
  );

  const applyLoadingToElement = useCallback(
    (target: HTMLElement, anchor: HTMLAnchorElement | null = null) => {
      if (
        target.hasAttribute("data-nav-loading") ||
        target.hasAttribute("data-loading-managed") ||
        target.hasAttribute("data-no-loading-text") ||
        isBackButton(target)
      ) {
        if (anchor && !anchor.hasAttribute("data-nav-link-loading")) {
          anchor.setAttribute("data-nav-link-loading", "true");
          anchor.setAttribute("aria-disabled", "true");
          savedButtonsRef.current.push({
            target,
            anchor,
            wasDisabled:
              target instanceof HTMLButtonElement ? target.disabled : false,
            savedTextNodes: [],
          });
        }
        return;
      }

      const textNodes = collectEditableTextNodes(target);
      if (textNodes.length === 0) {
        if (anchor) {
          anchor.setAttribute("data-nav-link-loading", "true");
          anchor.setAttribute("aria-disabled", "true");
          savedButtonsRef.current.push({
            target,
            anchor,
            wasDisabled: false,
            savedTextNodes: [],
          });
        }
        return;
      }

      const savedTextNodes: SavedTextNode[] = [];
      let replacedDefaultText = false;

      for (const node of textNodes) {
        const originalValue = node.nodeValue ?? "";
        savedTextNodes.push({ node, originalValue });

        if (hasResponsiveDisplayClass(node, target)) {
          node.nodeValue = LOADING_TEXT;
        } else if (!replacedDefaultText) {
          node.nodeValue = LOADING_TEXT;
          replacedDefaultText = true;
        } else {
          node.nodeValue = "";
        }
      }

      const wasDisabled =
        target instanceof HTMLButtonElement ? target.disabled : false;

      target.setAttribute("data-nav-loading", "true");
      target.setAttribute("aria-disabled", "true");
      if (target instanceof HTMLButtonElement) {
        target.disabled = true;
      }

      if (anchor && anchor !== target) {
        anchor.setAttribute("data-nav-link-loading", "true");
        anchor.setAttribute("aria-disabled", "true");
      }

      savedButtonsRef.current.push({
        target,
        anchor: anchor && anchor !== target ? anchor : null,
        wasDisabled,
        savedTextNodes,
      });
    },
    [],
  );

  const startNavigation = useCallback(
    (explicitElement?: HTMLElement | null) => {
      let buttonTarget = explicitElement ?? null;

      if (!buttonTarget && lastClickedButtonRef.current) {
        const age = Date.now() - lastClickedButtonRef.current.timestamp;
        if (age <= CLICK_CORRELATION_MS) {
          buttonTarget = lastClickedButtonRef.current.element;
        }
      }

      lastClickedButtonRef.current = null;
      isNavigatingRef.current = true;

      if (buttonTarget && buttonTarget.isConnected) {
        applyLoadingToElement(buttonTarget, null);
      }

      startLoading("navigation");
    },
    [applyLoadingToElement, startLoading],
  );

  const stopNavigation = useCallback(() => {
    stopLoading("navigation");
  }, [stopLoading]);

  useEffect(() => {
    const handleClickCapture = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const eventTarget = event.target;
      if (!(eventTarget instanceof Element)) return;

      const blockedElement = eventTarget.closest(
        '[data-nav-loading="true"], [data-nav-link-loading="true"], [data-nav-pending="true"]',
      );
      if (blockedElement) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      const anchor = eventTarget.closest("a");
      if (anchor instanceof HTMLAnchorElement) {
        if (!isInternalNavigationAnchor(anchor)) return;

        lastClickedButtonRef.current = null;
        isNavigatingRef.current = true;
        anchor.setAttribute("data-nav-pending", "true");

        const innerButton = anchor.querySelector("button");
        const visualTarget =
          innerButton instanceof HTMLElement ? innerButton : anchor;

        startLoading("navigation");
        queueMicrotask(() => {
          anchor.removeAttribute("data-nav-pending");
          if (isNavigatingRef.current && anchor.isConnected) {
            applyLoadingToElement(visualTarget, anchor);
          }
        });
        return;
      }

      const button = eventTarget.closest('button, [role="button"]');
      if (button instanceof HTMLElement) {
        if (
          button instanceof HTMLButtonElement &&
          (button.disabled || button.type === "reset")
        ) {
          return;
        }
        lastClickedButtonRef.current = {
          element: button,
          timestamp: Date.now(),
        };
      }
    };

    const handlePopState = () => {
      clearAllLoading();
    };

    const handlePageShow = () => {
      clearAllLoading();
    };

    const handleOffline = () => {
      if (isNavigatingRef.current) {
        stopNavigation();
      }
    };

    document.addEventListener("click", handleClickCapture, true);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("offline", handleOffline);

    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const { isRsc, isPrefetch, url } = isRscNavigationFetch(input, init);
      if (isPrefetch) {
        return originalFetch(input, init);
      }

      const recentClick = lastClickedButtonRef.current;
      const isTriggeredByRecentClick =
        recentClick !== null &&
        Date.now() - recentClick.timestamp <= CLICK_CORRELATION_MS;

      if (isRsc) {
        if (!isNavigatingRef.current && isTriggeredByRecentClick) {
          startNavigation(recentClick.element);
        }

        const routeBeforeFetch = `${window.location.pathname}?${window.location.search}`;
        try {
          const response = await originalFetch(input, init);
          return response;
        } catch (error) {
          const isAbort =
            error instanceof DOMException && error.name === "AbortError";
          if (!isAbort && isNavigatingRef.current) {
            setTimeout(() => {
              const routeNow = `${window.location.pathname}?${window.location.search}`;
              if (routeNow === routeBeforeFetch && isNavigatingRef.current) {
                stopNavigation();
              }
            }, 120);
          }
          throw error;
        }
      }

      const isApiCall = url.includes("/api/");
      let fetchToken: string | null = null;
      if (isApiCall && isTriggeredByRecentClick) {
        fetchCounterRef.current += 1;
        fetchToken = `fetch-${fetchCounterRef.current}`;
        startLoading(fetchToken);
      }

      try {
        return await originalFetch(input, init);
      } finally {
        if (fetchToken) {
          stopLoading(fetchToken);
        }
      }
    };

    return () => {
      document.removeEventListener("click", handleClickCapture, true);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("offline", handleOffline);
      window.fetch = originalFetch;
      clearTimers();
      restoreLoadingElements();
    };
  }, [
    applyLoadingToElement,
    clearAllLoading,
    clearTimers,
    restoreLoadingElements,
    startLoading,
    startNavigation,
    stopLoading,
    stopNavigation,
  ]);

  const contextValue = useMemo<LoadingContextValue>(
    () => ({
      isOverlayVisible,
      startLoading,
      stopLoading,
      startNavigation,
      stopNavigation,
    }),
    [
      isOverlayVisible,
      startLoading,
      stopLoading,
      startNavigation,
      stopNavigation,
    ],
  );

  return (
    <LoadingContext.Provider value={contextValue}>
      <Suspense fallback={null}>
        <RouteChangeWatcher onRouteChange={stopNavigation} />
      </Suspense>
      {children}
    </LoadingContext.Provider>
  );
}

export function useLoading() {
  const context = useContext(LoadingContext);
  if (!context) {
    throw new Error("useLoading must be used within LoadingProvider");
  }
  return context;
}

export function useLoadingRouter() {
  const router = useRouter();
  const { startNavigation, stopNavigation } = useLoading();

  const shouldTrackNavigation = useCallback((href: string) => {
    if (typeof window === "undefined") return false;
    try {
      const targetUrl = new URL(href, window.location.href);
      const currentUrl = new URL(window.location.href);
      return (
        targetUrl.origin === currentUrl.origin &&
        (targetUrl.pathname !== currentUrl.pathname ||
          targetUrl.search !== currentUrl.search)
      );
    } catch {
      return true;
    }
  }, []);

  const push = useCallback<typeof router.push>(
    (href, options) => {
      if (shouldTrackNavigation(href)) {
        startNavigation();
      }
      try {
        return router.push(href, options);
      } catch (error) {
        stopNavigation();
        throw error;
      }
    },
    [router, shouldTrackNavigation, startNavigation, stopNavigation],
  );

  const replace = useCallback<typeof router.replace>(
    (href, options) => {
      if (shouldTrackNavigation(href)) {
        startNavigation();
      }
      try {
        return router.replace(href, options);
      } catch (error) {
        stopNavigation();
        throw error;
      }
    },
    [router, shouldTrackNavigation, startNavigation, stopNavigation],
  );

  return useMemo(
    () => ({
      ...router,
      push,
      replace,
    }),
    [router, push, replace],
  );
}
