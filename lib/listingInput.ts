export function normalizePriceDraft(value: string): string {
  const cleaned = value.replace(/[^\d.]/g, "");
  const decimalIndex = cleaned.indexOf(".");
  if (decimalIndex < 0) return cleaned;
  const whole = cleaned.slice(0, decimalIndex);
  const fraction = cleaned.slice(decimalIndex + 1).replace(/\./g, "").slice(0, 2);
  return `${whole}.${fraction}`;
}

export function formatPriceDraft(value: string): string {
  if (!value.trim()) return "";
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed.toFixed(2) : value;
}

export function mergeKeywords(...keywordLists: string[][]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const keywordList of keywordLists) {
    for (const keyword of keywordList) {
      const trimmed = keyword.trim();
      const normalized = trimmed.toLowerCase();
      if (trimmed && !seen.has(normalized)) {
        seen.add(normalized);
        merged.push(trimmed);
      }
    }
  }
  return merged;
}
