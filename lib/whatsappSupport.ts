export const AYOKAH_WHATSAPP_NUMBER = "2349018954943";

export interface ActiveProductContext {
  title?: string | null;
  price?: string | number | null;
  currency?: string | null;
  imageUrl?: string | null;
  sku?: string | number | null;
  variant?: string | null;
}

export interface WhatsAppSupportContext {
  pageTitle?: string | null;
  pageUrl?: string | null;
  pathname?: string | null;
  product?: ActiveProductContext | null;
  customerName?: string | null;
  cartCount?: number;
  cartItems?: Array<{
    title?: string | null;
    quantity: number;
    selectedAttributes?: Record<string, string>;
  }>;
}

function formatPriceLabel(
  price?: string | number | null,
  currency?: string | null
): string | null {
  if (price === null || price === undefined || price === "") return null;
  const raw = String(price).trim();
  if (!raw) return null;
  return currency ? `${currency} ${raw}` : raw;
}

export function buildWhatsAppSupportMessage(
  ctx: WhatsAppSupportContext
): string {
  const cleanPath = ctx.pathname || "/";
  const resolvedUrl =
    ctx.pageUrl?.trim() || `https://ayokah.co.uk${cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`}`;

  const resolvedPage = ctx.pageTitle?.trim() || cleanPath;

  const greeting = ctx.customerName?.trim()
    ? `Hello Àyòkáh Support team, I'm ${ctx.customerName.trim()}.`
    : "Hello Àyòkáh Support team, I need a quick hand with my shopping.";

  const lines: string[] = [greeting, ""];

  if (ctx.product?.title) {
    lines.push("🛒 *Product Inquiry*");
    lines.push(`• *Product:* ${ctx.product.title.trim()}`);

    const formattedPrice = formatPriceLabel(
      ctx.product.price,
      ctx.product.currency
    );
    if (formattedPrice) {
      lines.push(`• *Price:* ${formattedPrice}`);
    }
    if (ctx.product.variant) {
      lines.push(`• *Option/Variant:* ${ctx.product.variant}`);
    }
    if (ctx.product.sku) {
      lines.push(`• *Item Ref/SKU:* ${ctx.product.sku}`);
    }
    if (ctx.product.imageUrl) {
      lines.push(`• *Image:* ${ctx.product.imageUrl}`);
    }
    lines.push("");
  }

  if (ctx.cartItems && ctx.cartItems.length > 0) {
    lines.push("🛒 *Cart Items*");
    ctx.cartItems.slice(0, 100).forEach((item) => {
      const title = item.title?.trim() || "Listing unavailable";
      const attributes = Object.entries(item.selectedAttributes ?? {})
        .map(([key, value]) => `${key}: ${value}`)
        .join(", ");
      lines.push(
        `• ${title} × ${item.quantity}${attributes ? ` (${attributes})` : ""}`,
      );
    });
    lines.push("");
  }

  lines.push("📍 *Current Context*");
  lines.push(`• *Page:* ${resolvedPage}`);
  lines.push(`• *Link:* ${resolvedUrl}`);
  if (typeof ctx.cartCount === "number" && ctx.cartCount > 0) {
    lines.push(`• *Items in Cart:* ${ctx.cartCount}`);
  }
  lines.push("");
  lines.push("Could you please help me with this?");

  return lines.join("\n");
}

export function buildWhatsAppSupportUrl(
  ctx: WhatsAppSupportContext,
  phoneNumber: string = AYOKAH_WHATSAPP_NUMBER
): string {
  const cleanPhone = phoneNumber.replace(/[^\d]/g, "");
  const message = buildWhatsAppSupportMessage(ctx);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
