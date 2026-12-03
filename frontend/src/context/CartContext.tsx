"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { CartItem, Product } from "../lib/types";
import { recordAffiliateClick, fetchProducts } from "../lib/api";
import { useCurrency } from "./CurrencyContext";

interface CartContextType {
  items: CartItem[];
  directOrderItem: CartItem | null;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (product: Product, quantity?: number) => void;
  openDirectOrder: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalCount: number;
  subtotalUSD: number;
  referralCode: string | null;
  isCheckoutModalOpen: boolean;
  openCheckoutModal: () => void;
  closeCheckoutModal: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { rates } = useCurrency();
  const [items, setItems] = useState<CartItem[]>([]);
  const [directOrderItem, setDirectOrderItem] = useState<CartItem | null>(null);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState<boolean>(false);
  const [referralCode, setReferralCode] = useState<string | null>(null);

  // Initialize cart and capture referral code from URL
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("amiele_cart");
      let parsedItems: CartItem[] = [];
      if (savedCart) {
        parsedItems = JSON.parse(savedCart);
        setItems(parsedItems);
      }

      // C10: On load, validate cart items against the database and remove nonexistent ones
      if (parsedItems.length > 0) {
        fetchProducts().then((liveProducts) => {
          if (liveProducts && liveProducts.length > 0) {
            const validIds = new Set(liveProducts.map((p) => p.id));
            const validItems = parsedItems.filter((i) => validIds.has(i.productId));
            if (validItems.length !== parsedItems.length) {
              setItems(validItems);
              try {
                localStorage.setItem("amiele_cart", JSON.stringify(validItems));
              } catch (e) {}
            }
          }
        }).catch((e) => console.warn("Cart validation skipped:", e));
      }

      // Check URL parameters for ?ref=... or ?aff=...
      const urlParams = new URLSearchParams(window.location.search);
      const ref = urlParams.get("ref") || urlParams.get("aff");
      if (ref) {
        const cleanRef = ref.trim().toUpperCase();
        setReferralCode(cleanRef);
        localStorage.setItem("amiele_referral_code", cleanRef);
        recordAffiliateClick(cleanRef, window.location.pathname);
      } else {
        const savedRef = localStorage.getItem("amiele_referral_code");
        if (savedRef) setReferralCode(savedRef);
      }
    } catch (e) {
      console.warn("Storage access failed:", e);
    }
  }, []);

  // Save cart changes
  const saveCart = (newItems: CartItem[]) => {
    setItems(newItems);
    try {
      localStorage.setItem("amiele_cart", JSON.stringify(newItems));
    } catch (e) {}
  };

  const openCart = () => setIsOpen(true);
  const closeCart = () => setIsOpen(false);
  const toggleCart = () => setIsOpen((prev) => !prev);

  const addItem = (product: Product, quantity: number = 1) => {
    const existingIndex = items.findIndex((i) => i.productId === product.id);
    const coverImage = product.images?.[0]?.storagePath || "/image/photo_2025-10-01_07-26-53.jpg";
    
    // Resolve price robustly across Product, CuratedProduct, and raw API schemas
    let resolvedCurrency = product.currency;
    let rawPrice = product.price;

    if (rawPrice === undefined || rawPrice === null) {
      if ((product as any).priceUSD !== undefined && (product as any).priceUSD !== null) {
        rawPrice = (product as any).priceUSD;
        resolvedCurrency = resolvedCurrency || "USD";
      } else if ((product as any).priceETB !== undefined && (product as any).priceETB !== null) {
        rawPrice = (product as any).priceETB;
        resolvedCurrency = resolvedCurrency || "ETB";
      } else {
        rawPrice = 85;
        resolvedCurrency = resolvedCurrency || "USD";
      }
    }
    const parsed = typeof rawPrice === "string" ? parseFloat(rawPrice) : Number(rawPrice);
    const priceNum = !isNaN(parsed) && parsed > 0 ? parsed : 85;

    let updated: CartItem[];
    if (existingIndex > -1) {
      updated = [...items];
      updated[existingIndex].quantity += quantity;
      if (!updated[existingIndex].price || updated[existingIndex].price === 0) {
        updated[existingIndex].price = priceNum;
      }
    } else {
      updated = [
        ...items,
        {
          id: `${product.id}-${Date.now()}`,
          productId: product.id,
          name: product.name,
          price: priceNum,
          currency: resolvedCurrency || "USD",
          image: coverImage,
          quantity: quantity,
          category: product.category,
        },
      ];
    }
    saveCart(updated);
    openCart();
  };

  const openDirectOrder = (product: Product, quantity: number = 1) => {
    const coverImage = product.images?.[0]?.storagePath || "/image/photo_2025-10-01_07-26-53.jpg";
    let resolvedCurrency = product.currency;
    let rawPrice = product.price;

    if (rawPrice === undefined || rawPrice === null) {
      if ((product as any).priceUSD !== undefined && (product as any).priceUSD !== null) {
        rawPrice = (product as any).priceUSD;
        resolvedCurrency = resolvedCurrency || "USD";
      } else if ((product as any).priceETB !== undefined && (product as any).priceETB !== null) {
        rawPrice = (product as any).priceETB;
        resolvedCurrency = resolvedCurrency || "ETB";
      } else {
        rawPrice = 85;
        resolvedCurrency = resolvedCurrency || "USD";
      }
    }
    const parsed = typeof rawPrice === "string" ? parseFloat(rawPrice) : Number(rawPrice);
    const priceNum = !isNaN(parsed) && parsed > 0 ? parsed : 85;

    const directItem: CartItem = {
      id: `direct-${product.id}-${Date.now()}`,
      productId: product.id,
      name: product.name,
      price: priceNum,
      currency: resolvedCurrency || "USD",
      image: coverImage,
      quantity: quantity,
      category: product.category,
    };

    setDirectOrderItem(directItem);
    closeCart();
    setIsCheckoutModalOpen(true);
  };

  const removeItem = (productId: string) => {
    const updated = items.filter((i) => i.productId !== productId);
    saveCart(updated);
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    const updated = items.map((i) => (i.productId === productId ? { ...i, quantity } : i));
    saveCart(updated);
  };

  const clearCart = () => {
    saveCart([]);
  };

  const totalCount = items.reduce((acc, curr) => acc + curr.quantity, 0);

  // Accurately convert each item to USD based on its individual currency and current exchange rates
  const subtotalUSD = items.reduce((acc, curr) => {
    const rawPrice = Number(curr.price) || 0;
    const itemCurrency = (curr.currency || "USD").toUpperCase();
    let priceInUSD = rawPrice;

    if (itemCurrency === "ETB") {
      priceInUSD = rawPrice / (rates.ETB || 105.8871);
    } else if (itemCurrency === "EUR") {
      priceInUSD = rawPrice / (rates.EUR || 0.92);
    } else if (itemCurrency === "USD" && rawPrice > 1000) {
      // Defensive fallback for legacy cart items saved with ETB price but labeled USD
      priceInUSD = rawPrice / (rates.ETB || 105.8871);
    }

    return acc + priceInUSD * (Number(curr.quantity) || 1);
  }, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        directOrderItem,
        isOpen,
        openCart,
        closeCart,
        toggleCart,
        addItem,
        openDirectOrder,
        removeItem,
        updateQuantity,
        clearCart,
        totalCount,
        subtotalUSD,
        referralCode,
        isCheckoutModalOpen,
        openCheckoutModal: () => {
          setDirectOrderItem(null);
          closeCart();
          setIsCheckoutModalOpen(true);
        },
        closeCheckoutModal: () => {
          setDirectOrderItem(null);
          setIsCheckoutModalOpen(false);
        },
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
