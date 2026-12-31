"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  image: string;
  businessId: string;
  businessName: string;
  quantity: number;
  stock: number;
}

interface CartContextType {
  items: CartItem[];
  cartCount: number;
  subtotal: number;
  addToCart: (item: CartItem) => boolean;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load the saved cart when the application starts.
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("marketplace_cart");

      if (savedCart) {
        const parsedCart: CartItem[] = JSON.parse(savedCart);
        setItems(parsedCart);
      }
    } catch (error) {
      console.error("Unable to load cart:", error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save changes to the browser.
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("marketplace_cart", JSON.stringify(items));
    }
  }, [items, isLoaded]);

  const addToCart = (item: CartItem): boolean => {
    if (item.stock < 1) return false;

    const existingItem = items.find(
      (cartItem) => cartItem.productId === item.productId
    );

    if (existingItem && existingItem.quantity >= item.stock) {
      return false;
    }

    setItems((currentItems) => {
      const existing = currentItems.find(
        (cartItem) => cartItem.productId === item.productId
      );

      if (existing) {
        return currentItems.map((cartItem) =>
          cartItem.productId === item.productId
            ? {
                ...cartItem,
                quantity: Math.min(cartItem.quantity + item.quantity, item.stock),
              }
            : cartItem
        );
      }

      return [...currentItems, item];
    });

    return true;
  };

  const updateQuantity = (productId: string, quantity: number) => {
    setItems((currentItems) =>
      currentItems
        .map((item) =>
          item.productId === productId
            ? {
                ...item,
                quantity: Math.min(Math.max(quantity, 1), item.stock),
              }
            : item
        )
        .filter((item) => item.stock > 0)
    );
  };

  const removeFromCart = (productId: string) => {
    setItems((currentItems) =>
      currentItems.filter((item) => item.productId !== productId)
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        cartCount,
        subtotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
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