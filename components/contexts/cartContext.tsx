"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type Dispatch,
  type SetStateAction,
} from "react";

export interface CartItem {
  productId: string;
  productName: string;
  size: string;
  sizeId: string | number;
  price: number;
  quantity: number;
  image?: string;
}

export type PaymentMethod = "pix" | "debito" | "credito";

export interface CheckoutData {
  name: string;
  email: string;
  whatsapp: string;
  deliveryDate: Date;
  deliveryMethod: "entrega" | "retirada";
  paymentMethod?: PaymentMethod;
  address_cep?: string;
  address?: string;
  address_rua?: string;
  address_bairro?: string;
  address_numero?: string;
  address_complemento?: string;
  address_referencia?: string;
}

export interface LastOrder {
  id?: string | number;
  orderCode?: string;
  total: number;
  items: CartItem[];
  paymentMethod?: PaymentMethod;
  deliveryMethod?: "entrega" | "retirada";
}

interface CartContextValue {
  items: CartItem[];
  checkoutData: CheckoutData | null;
  lastOrder: LastOrder | null;
  hydrated: boolean;
  addItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (productId: string, size: string) => void;
  updateQuantity: (productId: string, size: string, quantity: number) => void;
  clearItems: () => void;
  clearCart: () => void;
  setCheckoutData: Dispatch<SetStateAction<CheckoutData | null>>;
  setLastOrder: Dispatch<SetStateAction<LastOrder | null>>;
  total: number;
  itemCount: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);


export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [checkoutData, setCheckoutData] = useState<CheckoutData | null>(null);
  const [lastOrder, setLastOrder] = useState<LastOrder | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      const stored = localStorage.getItem("cart");
      if (stored) {
        setItems(JSON.parse(stored) as CartItem[]);
      }
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem("cart", JSON.stringify(items));
    }
  }, [items, hydrated]);

  const addItem = useCallback((item: Omit<CartItem, "quantity">) => {
    setItems((prev) => {
      const existing = prev.find(
        (i) => i.productId === item.productId && i.size === item.size
      );

      if (existing) {
        return prev.map((i) =>
          i.productId === item.productId && i.size === item.size
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }

      return [...prev, { ...item, quantity: 1 }];
    });
  }, []);

  const removeItem = useCallback((productId: string, size: string) => {
    setItems((prev) =>
      prev.filter((i) => !(i.productId === productId && i.size === size))
    );
  }, []);

  const updateQuantity = useCallback(
    (productId: string, size: string, quantity: number) => {
      if (quantity <= 0) {
        setItems((prev) =>
          prev.filter((i) => !(i.productId === productId && i.size === size))
        );
        return;
      }

      setItems((prev) =>
        prev.map((i) =>
          i.productId === productId && i.size === size
            ? { ...i, quantity }
            : i
        )
      );
    },
    []
  );

  const clearItems = useCallback(() => setItems([]), []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCheckoutData(null);
  }, []);

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const itemCount = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        checkoutData,
        lastOrder,
        addItem,
        removeItem,
        updateQuantity,
        clearItems,
        clearCart,
        setCheckoutData,
        setLastOrder,
        hydrated,
        total,
        itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
};