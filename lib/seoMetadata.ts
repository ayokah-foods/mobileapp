export function truncateMetadataText(value: string, maxLength: number): string {
  if (!Number.isInteger(maxLength) || maxLength < 1) {
    throw new RangeError("maxLength must be a positive integer.");
  }

  const normalized = value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (normalized.length <= maxLength) return normalized;

  const suffix = maxLength > 1 ? "…" : "";
  const contentLength = maxLength - suffix.length;
  const wordBoundary = normalized.lastIndexOf(" ", contentLength);
  const end =
    wordBoundary >= Math.ceil(contentLength * 0.7)
      ? wordBoundary
      : contentLength;

  return `${normalized.slice(0, end).trimEnd()}${suffix}`;
}

export function truncatePageTitle(title: string): string {
  return truncateMetadataText(title, 48);
}
