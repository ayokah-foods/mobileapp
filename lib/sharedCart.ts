import type { CartLine, SelectedAttributes } from "@/services/commerce";

export interface SharedCartEntry {
  slug: string;
  quantity: number;
  selectedAttributes: SelectedAttributes;
}

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function decodeSharedCart(value: string): SharedCartEntry[] {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (character) =>
    character.charCodeAt(0),
  );
  const decoded = JSON.parse(new TextDecoder().decode(bytes)) as {
    items?: Array<{
      s?: unknown;
      q?: unknown;
      a?: unknown;
    }>;
  };
  if (!Array.isArray(decoded.items)) throw new Error("Invalid cart");

  return decoded.items.slice(0, 100).flatMap((item) => {
    if (
      typeof item.s !== "string" ||
      typeof item.q !== "number" ||
      !Number.isInteger(item.q) ||
      item.q < 1 ||
      typeof item.a !== "object" ||
      item.a === null ||
      Array.isArray(item.a) ||
      !Object.values(item.a).every((value) => typeof value === "string")
    ) {
      return [];
    }
    return [
      {
        slug: item.s,
        quantity: item.q,
        selectedAttributes: item.a as SelectedAttributes,
      },
    ];
  });
}

export function buildSharedCartUrl(
  origin: string,
  cartItems: CartLine[],
): string {
  const items = cartItems
    .slice(0, 100)
    .filter((item) => item.listing?.slug)
    .map((item) => ({
      s: item.listing!.slug,
      q: item.quantity,
      a: item.selected_attributes,
    }));
  if (items.length === 0) return `${origin.replace(/\/+$/, "")}/cart`;

  const payload = encodeBase64Url(JSON.stringify({ items }));
  const url = new URL("/cart", origin);
  url.searchParams.set("shared", payload);
  return url.toString();
}
