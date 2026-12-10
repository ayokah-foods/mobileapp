export const CHECKOUT_SUPPORT_NUDGE_EVENT = "ayokah:checkout-support-nudge";

export type CheckoutSupportNudgeKind = "shipping" | "payment";

export const checkoutSupportNudgeMessages: Record<
  CheckoutSupportNudgeKind,
  string
> = {
  shipping: "Still waiting for your shipping rate? We’re online to help on WhatsApp.",
  payment: "We’re online to help if you have any issues with payment.",
};

export function dispatchCheckoutSupportNudge(
  kind: CheckoutSupportNudgeKind,
) {
  window.dispatchEvent(
    new CustomEvent<CheckoutSupportNudgeKind>(
      CHECKOUT_SUPPORT_NUDGE_EVENT,
      { detail: kind },
    ),
  );
}
