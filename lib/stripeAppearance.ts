import type { Appearance } from "@stripe/stripe-js";

export function getStripeAppearance(): Appearance {
  const styles = getComputedStyle(document.documentElement);
  const variable = (name: string) => styles.getPropertyValue(name).trim();
  return {
    theme: window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "night"
      : "stripe",
    variables: {
      colorPrimary: variable("--primary"),
      colorBackground: variable("--background"),
      colorText: variable("--foreground"),
      colorTextSecondary: variable("--muted"),
      colorDanger: variable("--tertiary"),
      colorIcon: variable("--primary"),
      fontFamily: styles.getPropertyValue("--font-elms-sans").trim()
        ? `${variable("--font-elms-sans")}, sans-serif`
        : "inherit",
      spacingUnit: "4px",
      borderRadius: "12px",
    },
    rules: {
      ".Input": {
        borderColor: variable("--border"),
        backgroundColor: variable("--background"),
        boxShadow: "none",
      },
      ".Input:focus": {
        borderColor: variable("--primary"),
        boxShadow: `0 0 0 2px color-mix(in srgb, ${variable("--primary")} 20%, transparent)`,
      },
      ".Label": {
        color: variable("--foreground"),
        fontWeight: "600",
      },
      ".Tab": {
        borderColor: variable("--border"),
        backgroundColor: variable("--surface"),
      },
      ".Tab--selected": {
        borderColor: variable("--primary"),
        color: variable("--primary"),
      },
      ".Block": {
        borderColor: variable("--border"),
        backgroundColor: variable("--background"),
      },
    },
  };
}
