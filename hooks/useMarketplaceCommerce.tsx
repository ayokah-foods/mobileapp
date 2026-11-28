"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { apiClient } from "@/lib/api";
import {
  AUTH_SESSION_CLEARED_EVENT,
  AUTH_SESSION_UPDATED_EVENT,
} from "@/services/authSession";
import {
  addWishlistItem,
  fetchCart,
  fetchWishlist,
  removeWishlistItem,
  syncCart as syncCartRequest,
  type CartLine,
  type CartListing,
  type SelectedAttributes,
  type WishlistEntry,
} from "@/services/commerce";
import type { PublicListingDetail } from "@/services/listings";

const CART_STORAGE_KEY = "ayokah_cart";
const CART_SESSION_KEY = "ayokah_cart_session_id";

interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface AddToCartResult {
  added: boolean;
  reason?: "stock" | "variation";
}

interface MarketplaceCommerceValue {
  cartItems: CartLine[];
  cartCount: number;
  cartReady: boolean;
  cartError: string | null;
  wishlistItems: WishlistEntry[];
  wishlistCount: number;
  wishlistIds: Set<number>;
  wishlistReady: boolean;
  isAuthenticated: boolean;
  currentUser: AuthUser | null;
  addToCart: (
    listing: PublicListingDetail,
    quantity: number,
    selectedAttributes: SelectedAttributes,
  ) => AddToCartResult;
  updateCartQuantity: (listingId: number, attributes: SelectedAttributes, quantity: number) => boolean;
  removeCartItem: (listingId: number, attributes: SelectedAttributes) => void;
  toggleWishlist: (listingId: number) => Promise<void>;
  refreshWishlist: () => Promise<void>;
}

const MarketplaceCommerceContext =
  createContext<MarketplaceCommerceValue | null>(null);

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  return "Your cart could not sync with the server.";
}

function getOrCreateCartSessionId(): string {
  const existing = window.localStorage.getItem(CART_SESSION_KEY);
  if (existing) return existing;

  const sessionId =
    typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : Array.from(crypto.getRandomValues(new Uint8Array(16)))
          .map((byte) => byte.toString(16).padStart(2, "0"))
          .join("");
  window.localStorage.setItem(CART_SESSION_KEY, sessionId);
  return sessionId;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSelectedAttributes(value: unknown): value is SelectedAttributes {
  return (
    isRecord(value) &&
    Object.values(value).every((attribute) => typeof attribute === "string")
  );
}

function isCartListing(value: unknown): value is CartListing {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "number" &&
    typeof value.title === "string" &&
    typeof value.slug === "string" &&
    (value.type === "product" || value.type === "service") &&
    typeof value.stock_quantity === "number" &&
    typeof value.regular_price === "number" &&
    (value.sales_price === null || typeof value.sales_price === "number") &&
    typeof value.unit_price === "number" &&
    typeof value.currency === "string" &&
    Array.isArray(value.images) &&
    value.images.every(
      (image) => isRecord(image) && typeof image.url === "string",
    ) &&
    Array.isArray(value.variant_prices) &&
    (value.shop === null ||
      (isRecord(value.shop) &&
        typeof value.shop.name === "string" &&
        typeof value.shop.slug === "string"))
  );
}

function isCartLine(value: unknown): value is CartLine {
  if (!isRecord(value)) return false;
  return (
    typeof value.listing_id === "number" &&
    Number.isInteger(value.quantity) &&
    typeof value.quantity === "number" &&
    value.quantity > 0 &&
    isSelectedAttributes(value.selected_attributes) &&
    (value.listing === null || isCartListing(value.listing))
  );
}

function readStoredCart(): CartLine[] {
  const stored = window.localStorage.getItem(CART_STORAGE_KEY);
  if (!stored) return [];
  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed) || !parsed.every(isCartLine)) {
    throw new Error("The saved cart has an invalid format.");
  }
  return parsed;
}

function storeCart(items: CartLine[]): void {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

function sortAttributes(attributes: SelectedAttributes): SelectedAttributes {
  return Object.fromEntries(
    Object.entries(attributes).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
  );
}

function cartLineKey(listingId: number, attributes: SelectedAttributes): string {
  return `${listingId}:${JSON.stringify(sortAttributes(attributes))}`;
}

function toCartListing(
  listing: PublicListingDetail,
  selectedAttributes: SelectedAttributes,
): CartListing {
  const variant = listing.variant_prices?.find(
    (candidate) =>
      cartLineKey(listing.id, candidate.attributes) ===
      cartLineKey(listing.id, selectedAttributes),
  );
  const displayPrice = variant
    ? variant.price *
      (listing.conversion_applied ? listing.conversion_rate ?? 1 : 1)
    : (listing.display_sales_price ?? listing.display_regular_price);

  return {
    id: listing.id,
    title: listing.title,
    slug: listing.slug,
    type: listing.type,
    stock_quantity: listing.stock_quantity,
    regular_price: listing.display_regular_price,
    sales_price: listing.display_sales_price,
    unit_price: displayPrice,
    currency: listing.display_currency,
    variant_prices: listing.variant_prices ?? [],
    images: listing.images.slice(0, 1),
    shop: listing.shop ? { name: listing.shop.name, slug: listing.shop.slug } : null,
  };
}

export function MarketplaceCommerceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [cartItems, setCartItems] = useState<CartLine[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const [wishlistItems, setWishlistItems] = useState<WishlistEntry[]>([]);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [wishlistReady, setWishlistReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());

  const syncCart = useCallback((items: CartLine[]): Promise<void> => {
    const operation = syncQueueRef.current.then(async () => {
      if (!sessionIdRef.current) {
        throw new Error("The cart session has not been initialized.");
      }
      await syncCartRequest(sessionIdRef.current, items);
      setCartError(null);
    });
    syncQueueRef.current = operation.catch(() => undefined);
    return operation.catch((error: unknown) => {
      const message = getErrorMessage(error);
      setCartError(message);
      throw error;
    });
  }, []);

  const reportCartSync = useCallback(
    (items: CartLine[]) => {
      void syncCart(items).catch(() => {
        toast.error("Cart saved on this device. We’ll retry syncing at checkout.");
      });
    },
    [syncCart],
  );

  const refreshWishlist = useCallback(async () => {
    try {
      const sessionResponse = await apiClient.get<{ user: AuthUser }>(
        "/auth/session",
      );
      setCurrentUser(sessionResponse.data.user);
      const wishlist = await fetchWishlist();
      setWishlistItems(wishlist.items);
      setWishlistCount(wishlist.total);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        setCurrentUser(null);
        setWishlistItems([]);
        setWishlistCount(0);
        return;
      }
      setWishlistReady(true);
      throw error;
    } finally {
      setWishlistReady(true);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const initializeCart = async () => {
      try {
        sessionIdRef.current = getOrCreateCartSessionId();
        const storedItems = readStoredCart();
        if (active) setCartItems(storedItems);

        const remoteCart = await fetchCart(sessionIdRef.current);
        let resolvedItems = remoteCart.items;
        if (resolvedItems.length === 0 && storedItems.length > 0) {
          const restoredCart = await syncCartRequest(
            sessionIdRef.current,
            storedItems,
          );
          resolvedItems = restoredCart.items;
        }
        if (active) {
          setCartItems(resolvedItems);
          storeCart(resolvedItems);
          setCartError(null);
        }
      } catch (error) {
        if (active) setCartError(getErrorMessage(error));
      } finally {
        if (active) setCartReady(true);
      }
    };

    void initializeCart();
    void Promise.resolve()
      .then(() => refreshWishlist())
      .catch((error: unknown) => {
        if (active) toast.error(getErrorMessage(error));
      });

    const handleAuthUpdate = () => {
      void refreshWishlist().catch((error: unknown) =>
        toast.error(getErrorMessage(error)),
      );
    };
    const handleAuthClear = () => {
      setCurrentUser(null);
      setWishlistItems([]);
      setWishlistCount(0);
      setWishlistReady(true);
    };
    window.addEventListener(AUTH_SESSION_UPDATED_EVENT, handleAuthUpdate);
    window.addEventListener(AUTH_SESSION_CLEARED_EVENT, handleAuthClear);

    return () => {
      active = false;
      window.removeEventListener(AUTH_SESSION_UPDATED_EVENT, handleAuthUpdate);
      window.removeEventListener(AUTH_SESSION_CLEARED_EVENT, handleAuthClear);
    };
  }, [refreshWishlist]);

  const updateCart = useCallback(
    (nextItems: CartLine[]) => {
      setCartItems(nextItems);
      storeCart(nextItems);
      reportCartSync(nextItems);
    },
    [reportCartSync],
  );

  const addToCart = useCallback(
    (
      listing: PublicListingDetail,
      quantity: number,
      selectedAttributes: SelectedAttributes,
    ): AddToCartResult => {
      if (
        listing.variant_prices?.length &&
        !listing.variant_prices.some(
          (variant) =>
            cartLineKey(listing.id, variant.attributes) ===
            cartLineKey(listing.id, selectedAttributes),
        )
      ) {
        return { added: false, reason: "variation" };
      }

      const key = cartLineKey(listing.id, selectedAttributes);
      const existing = cartItems.find(
        (item) => cartLineKey(item.listing_id, item.selected_attributes) === key,
      );
      const nextQuantity = (existing?.quantity ?? 0) + quantity;
      if (listing.type !== "service" && nextQuantity > listing.stock_quantity) {
        return { added: false, reason: "stock" };
      }
      const cartListing = toCartListing(listing, selectedAttributes);
      const nextItems = existing
        ? cartItems.map((item) =>
            cartLineKey(item.listing_id, item.selected_attributes) === key
              ? { ...item, quantity: nextQuantity, listing: cartListing }
              : item,
          )
        : [
            ...cartItems,
            {
              listing_id: listing.id,
              quantity,
              selected_attributes: selectedAttributes,
              listing: cartListing,
            },
          ];
      updateCart(nextItems);
      return { added: true };
    },
    [cartItems, updateCart],
  );

  const updateCartQuantity = useCallback(
    (listingId: number, attributes: SelectedAttributes, quantity: number) => {
      const key = cartLineKey(listingId, attributes);
      const target = cartItems.find(
        (item) => cartLineKey(item.listing_id, item.selected_attributes) === key,
      );
      if (!target) return false;
      if (
        target.listing?.type !== "service" &&
        quantity > (target.listing?.stock_quantity ?? 0)
      ) {
        return false;
      }
      const nextItems = cartItems.map((item) =>
        cartLineKey(item.listing_id, item.selected_attributes) === key
          ? { ...item, quantity: Math.max(1, quantity) }
          : item,
      );
      updateCart(nextItems);
      return true;
    },
    [cartItems, updateCart],
  );

  const removeCartItem = useCallback(
    (listingId: number, attributes: SelectedAttributes) => {
      const key = cartLineKey(listingId, attributes);
      updateCart(
        cartItems.filter(
          (item) =>
            cartLineKey(item.listing_id, item.selected_attributes) !== key,
        ),
      );
    },
    [cartItems, updateCart],
  );

  const toggleWishlist = useCallback(
    async (listingId: number) => {
      if (!currentUser) {
        throw new Error("Sign in to save items to your wishlist.");
      }
      const existing = wishlistItems.find(
        (item) => item.listing_id === listingId,
      );
      if (existing) {
        await removeWishlistItem(listingId);
        setWishlistItems((items) =>
          items.filter((item) => item.listing_id !== listingId),
        );
        setWishlistCount((count) => Math.max(0, count - 1));
        return;
      }
      const added = await addWishlistItem(listingId);
      setWishlistItems((items) => [added, ...items]);
      setWishlistCount((count) => count + 1);
    },
    [currentUser, wishlistItems],
  );

  const value = useMemo<MarketplaceCommerceValue>(
    () => ({
      cartItems,
      cartCount: cartItems.reduce((total, item) => total + item.quantity, 0),
      cartReady,
      cartError,
      wishlistItems,
      wishlistCount,
      wishlistIds: new Set(wishlistItems.map((item) => item.listing_id)),
      wishlistReady,
      isAuthenticated: currentUser !== null,
      currentUser,
      addToCart,
      updateCartQuantity,
      removeCartItem,
      toggleWishlist,
      refreshWishlist,
    }),
    [
      addToCart,
      cartError,
      cartItems,
      cartReady,
      currentUser,
      refreshWishlist,
      removeCartItem,
      toggleWishlist,
      updateCartQuantity,
      wishlistCount,
      wishlistItems,
      wishlistReady,
    ],
  );

  return (
    <MarketplaceCommerceContext.Provider value={value}>
      {children}
    </MarketplaceCommerceContext.Provider>
  );
}

export function useMarketplaceCommerce(): MarketplaceCommerceValue {
  const context = useContext(MarketplaceCommerceContext);
  if (!context) {
    throw new Error(
      "useMarketplaceCommerce must be used within MarketplaceCommerceProvider.",
    );
  }
  return context;
}
