import { apiClient } from "@/lib/api";

export type SelectedAttributes = Record<string, string>;

export interface CartListing {
  id: number;
  title: string;
  slug: string;
  type: "product" | "service";
  category?: { id: number; slug: string } | null;
  stock_quantity: number;
  regular_price: number;
  sales_price: number | null;
  unit_price: number;
  currency: string;
  variant_prices: { attributes: SelectedAttributes; price: number }[];
  attributes: Record<string, unknown> | null;
  conversion_rate?: number | null;
  display_unit_price?: number;
  display_currency?: string;
  images: { url: string; is_primary?: boolean }[];
  shop: { name: string; slug: string } | null;
}

export interface CartLine {
  id?: number;
  cart_id?: number;
  listing_id: number;
  quantity: number;
  selected_attributes: SelectedAttributes;
  created_at?: string;
  listing: CartListing | null;
}

export interface CartResponse {
  id: number;
  session_id: string | null;
  user_id: number | null;
  items: CartLine[];
  total_items_count: number;
  subtotal: number;
  updated_at: string;
}

export interface WishlistEntry {
  id: number;
  user_id: number;
  listing_id: number;
  created_at: string;
  listing: {
    id: number;
    title: string;
    slug: string;
    regular_price: number;
    sales_price: number | null;
    display_regular_price?: number;
    display_sales_price?: number | null;
    display_currency?: string;
    currency?: string;
    images: { url: string; is_primary?: boolean }[] | null;
    shop: { name: string; slug: string } | null;
  } | null;
}

export interface CheckoutItem {
  listing_id: number;
  quantity: number;
  selected_attributes: SelectedAttributes;
}

export type FulfillmentMethod =
  | "seller_self_fulfillment"
  | "platform_fulfillment"
  | "pickup";

export interface CheckoutInitPayload {
  funnel_id?: string;
  session_id?: string;
  email: string;
  phone: string;
  first_name: string;
  last_name?: string;
  fulfillment_method: FulfillmentMethod;
  shipping_address?: {
    address_line?: string;
    city?: string;
    state?: string;
    country?: string;
    country_code?: string;
    postal_code?: string;
    place_id?: string;
  };
  items?: CheckoutItem[];
  promo_code?: string;
}

export interface CheckoutInitResponse {
  status: string;
  checkout_session_id: number;
  subtotal: number;
  discount_amount: number;
  promo_code: string | null;
  total_amount: number;
  currency: string;
  shipping: {
    method: FulfillmentMethod;
    courier_name: string;
    expected_date: string;
    price: number;
  };
}

export interface PaymentIntentResponse {
  status: string;
  client_secret: string;
  publishable_key: string;
  payment_intent_id: string;
  amount: number;
  currency: string;
}

export async function fetchCart(sessionId: string): Promise<CartResponse> {
  const { data } = await apiClient.get<CartResponse>("/cart", {
    params: { session_id: sessionId },
  });
  return data;
}

export async function syncCart(
  sessionId: string,
  items: CartLine[],
): Promise<CartResponse> {
  const { data } = await apiClient.post<CartResponse>("/cart/sync", {
    session_id: sessionId,
    items: items.map(({ listing_id, quantity, selected_attributes }) => ({
      listing_id,
      quantity,
      selected_attributes,
    })),
  });
  return data;
}

export async function fetchWishlist(): Promise<{
  total: number;
  items: WishlistEntry[];
}> {
  const { data } = await apiClient.get<{ total: number; items: WishlistEntry[] }>(
    "/wishlist",
    { params: { limit: 100, offset: 0 } },
  );
  return data;
}

export async function addWishlistItem(listingId: number): Promise<WishlistEntry> {
  const { data } = await apiClient.post<WishlistEntry>("/wishlist", {
    listing_id: listingId,
  });
  return data;
}

export async function removeWishlistItem(listingId: number): Promise<void> {
  await apiClient.delete(`/wishlist/${listingId}`);
}

export async function initializeCheckout(
  payload: CheckoutInitPayload,
): Promise<CheckoutInitResponse> {
  const { data } = await apiClient.post<CheckoutInitResponse>(
    "/cart/checkout/init",
    payload,
  );
  return data;
}

export async function recordCheckoutOpened(payload: {
  funnel_id: string;
  session_id: string;
}): Promise<void> {
  await apiClient.post("/cart/checkout/opened", payload);
}

export async function createPaymentIntent(
  checkoutSessionId: number,
): Promise<PaymentIntentResponse> {
  const { data } = await apiClient.post<PaymentIntentResponse>(
    "/cart/checkout/payment-intent",
    { checkout_session_id: checkoutSessionId, currency: "GBP" },
  );
  return data;
}

export async function confirmCheckoutPayment(
  checkoutSessionId: number,
  paymentIntentId: string,
): Promise<{
  status: string;
  checkout_status: string;
  payment_intent_id: string;
}> {
  const { data } = await apiClient.post(
    "/cart/checkout/confirm-payment",
    {
      checkout_session_id: checkoutSessionId,
      payment_intent_id: paymentIntentId,
    },
  );
  return data;
}
