"use client";

import { useEffect, useState } from "react";
import { sanitizeRichText } from "@/lib/richText";

export function RichTextContent({
  content,
  emptyMessage = "The seller has not added a description yet.",
}: {
  content: string | null | undefined;
  emptyMessage?: string;
}) {
  const [safeHtml, setSafeHtml] = useState<string | null>(null);
  const hasContent = Boolean(content?.trim());

  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setSafeHtml(sanitizeRichText(content ?? "")),
      0,
    );
    return () => window.clearTimeout(timeoutId);
  }, [content]);

  return (
    <div className="text-sm leading-7 text-muted sm:text-base [&_b]:font-bold [&_em]:italic [&_i]:italic [&_li]:my-1 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_p]:my-3 [&_strong]:font-bold [&_u]:underline [&_ul]:my-4 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
      {safeHtml !== null ? (
        hasContent && safeHtml ? (
          <div dangerouslySetInnerHTML={{ __html: safeHtml }} />
        ) : (
          <p>{emptyMessage}</p>
        )
      ) : hasContent ? (
        <p className="whitespace-pre-line">{content}</p>
      ) : (
        <p>{emptyMessage}</p>
      )}
    </div>
  );
}
