"use client";

import { useEffect, useRef, useState } from "react";
import { FileDown } from "lucide-react";
import { getServiceAttachment, type ServiceMessage } from "@/services/serviceChat";

export function ChatAttachment({ conversationId, message }: { conversationId: string; message: ServiceMessage }) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const objectUrl = useRef("");
  const active = useRef(false);
  const attachment = message.attachment;

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, []);

  if (!attachment) return null;

  async function load() {
    if (!attachment) return;
    setLoading(true);
    setError("");
    try {
      const data = await getServiceAttachment(conversationId, message.id);
      if (!active.current) return;
      const blob = new Blob([data], { type: attachment.media_type });
      objectUrl.current = URL.createObjectURL(blob);
      setUrl(objectUrl.current);
    } catch (reason) {
      console.error("Could not load chat attachment.", reason);
      if (active.current) setError("Could not load this attachment. Please try again.");
    } finally {
      if (active.current) setLoading(false);
    }
  }

  return (
    <div className="mt-2 max-w-full text-sm">
      {!url && (
        <button type="button" disabled={loading} onClick={load} className="flex min-h-11 max-w-full items-center gap-2 rounded-xl border border-current/20 px-3 text-left font-semibold disabled:opacity-60">
          <FileDown size={18} className="shrink-0" aria-hidden="true" />
          <span className="break-all">{loading ? "Loading..." : attachment.filename}</span>
        </button>
      )}
      {url && attachment.media_type.startsWith("image/") && (
        /* Chat images are authorized blobs, not public image URLs. */
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={attachment.filename} className="max-h-80 max-w-full rounded-xl object-contain" />
      )}
      {url && attachment.media_type.startsWith("video/") && <video src={url} controls className="max-h-80 max-w-full rounded-xl" />}
      {url && !attachment.media_type.startsWith("image/") && !attachment.media_type.startsWith("video/") && (
        <a href={url} download={attachment.filename} className="inline-flex min-h-11 items-center gap-2 underline"><FileDown size={18} aria-hidden="true" /> Download {attachment.filename}</a>
      )}
      {error && <p role="alert" className="mt-1 text-xs">{error}</p>}
    </div>
  );
}
