
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

export type CartProduct = {
  id: number;
  name: string;
  price: number;
  delivery_fee: number;
  category: string;
  emoji: string;
};

type CartItem = {
  product: CartProduct;
  quantity: number;
};

type CartContextType = {
  items: CartItem[];
  addToCart: (product: CartProduct) => void;
  removeFromCart: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  total: number;
  deliveryTotal: number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("mac-store-cart");

    if (saved) {
      try {
        const parsed = JSON.parse(saved);

        setItems(
          parsed.map((item: CartItem) => ({
            ...item,
            product: {
              ...item.product,
              delivery_fee: Number(item.product.delivery_fee ?? 0),
            },
          }))
        );
      } catch {
        localStorage.removeItem("mac-store-cart");
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("mac-store-cart", JSON.stringify(items));
  }, [items]);

  function addToCart(product: CartProduct) {
    setItems((current) => {
      const existing = current.find(
        (item) => item.product.id === product.id
      );

      if (existing) {
        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { product, quantity: 1 }];
    });
  }

  function removeFromCart(id: number) {
    setItems((current) =>
      current.filter((item) => item.product.id !== id)
    );
  }

  function updateQuantity(id: number, quantity: number) {
    if (quantity < 1) return;

    setItems((current) =>
      current.map((item) =>
        item.product.id === id ? { ...item, quantity } : item
      )
    );
  }

  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  // Delivery fee is charged for every unit ordered.
  const deliveryTotal = items.reduce(
    (sum, item) =>
      sum + item.product.delivery_fee * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        total,
        deliveryTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}

