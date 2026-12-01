import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useEffect, useState } from 'react';
import { BuyerRole, CartItem, CatalogProduct } from '@/types/domain';

const CUSTOMER_CART_KEY = 'califnco_customer_cart_v2';
const DEALER_CART_KEY = 'califnco_dealer_cart_v2';

interface CartContextValue {
  customerItems: CartItem[];
  dealerItems: CartItem[];
  customerCount: number;
  dealerCount: number;
  addToCart: (product: CatalogProduct, quantity: number, buyerRole: BuyerRole) => void;
  updateQuantity: (productId: string, quantity: number, buyerRole: BuyerRole) => void;
  removeFromCart: (productId: string, buyerRole: BuyerRole) => void;
  clearCart: (buyerRole: BuyerRole) => void;
}

export const CartContext = createContext<CartContextValue | null>(null);

function getMinQuantity(product: CatalogProduct, buyerRole: BuyerRole): number {
  if (buyerRole === 'dealer') {
    return Math.max(1, product.dealerPricing?.minimumOrderQuantity ?? 1);
  }
  return 1;
}

function mutateCartList(
  list: CartItem[],
  product: CatalogProduct,
  quantity: number,
  buyerRole: BuyerRole
): CartItem[] {
  const minQty = getMinQuantity(product, buyerRole);
  const clampedQty = Math.min(product.stock, Math.max(minQty, quantity));
  const existing = list.find((item) => item.product.productId === product.productId);

  if (existing) {
    return list.map((item) =>
      item.product.productId === product.productId
        ? {
            product,
            quantity: Math.min(product.stock, existing.quantity + quantity),
          }
        : item
    );
  }

  return [...list, { product, quantity: clampedQty }];
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [customerItems, setCustomerItems] = useState<CartItem[]>([]);
  const [dealerItems, setDealerItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    async function restore() {
      try {
        const [customerRaw, dealerRaw] = await Promise.all([
          AsyncStorage.getItem(CUSTOMER_CART_KEY),
          AsyncStorage.getItem(DEALER_CART_KEY),
        ]);
        if (customerRaw) setCustomerItems(JSON.parse(customerRaw) as CartItem[]);
        if (dealerRaw) setDealerItems(JSON.parse(dealerRaw) as CartItem[]);
      } catch {
        // Ignore corrupted local cart
      } finally {
        setHydrated(true);
      }
    }
    void restore();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void AsyncStorage.setItem(CUSTOMER_CART_KEY, JSON.stringify(customerItems));
  }, [customerItems, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void AsyncStorage.setItem(DEALER_CART_KEY, JSON.stringify(dealerItems));
  }, [dealerItems, hydrated]);

  const getSetter = (buyerRole: BuyerRole) =>
    buyerRole === 'dealer' ? setDealerItems : setCustomerItems;

  const addToCart = useCallback(
    (product: CatalogProduct, quantity: number, buyerRole: BuyerRole) => {
      if (product.stock <= 0) return;
      getSetter(buyerRole)((prev) => mutateCartList(prev, product, quantity, buyerRole));
    },
    []
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number, buyerRole: BuyerRole) => {
      getSetter(buyerRole)((prev) => {
        if (quantity <= 0) {
          return prev.filter((item) => item.product.productId !== productId);
        }
        return prev.map((item) => {
          if (item.product.productId !== productId) return item;
          const minQty = getMinQuantity(item.product, buyerRole);
          const nextQty = Math.min(item.product.stock, Math.max(minQty, quantity));
          return { ...item, quantity: nextQty };
        });
      });
    },
    []
  );

  const removeFromCart = useCallback((productId: string, buyerRole: BuyerRole) => {
    getSetter(buyerRole)((prev) =>
      prev.filter((item) => item.product.productId !== productId)
    );
  }, []);

  const clearCart = useCallback((buyerRole: BuyerRole) => {
    getSetter(buyerRole)([]);
  }, []);

  const customerCount = customerItems.reduce((sum, item) => sum + item.quantity, 0);
  const dealerCount = dealerItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        customerItems,
        dealerItems,
        customerCount,
        dealerCount,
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
