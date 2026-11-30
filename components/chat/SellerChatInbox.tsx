"use client";

import { useEffect, useState } from "react";
import { RelativeTime } from "@/components/common/RelativeTime";
import Link from "next/link";
import {
  listServiceConversations,
  serviceChatEnabled,
  type ServiceConversation,
} from "@/services/serviceChat";
import { Clock, User } from "lucide-react";

export function SellerChatInbox({ selectedId }: { selectedId?: string }) {
  const [conversations, setConversations] = useState<ServiceConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [more, setMore] = useState(false);

  useEffect(() => {
    if (!serviceChatEnabled) return;
    let active = true;
    listServiceConversations()
      .then((items) => {
        if (!active) return;
        setConversations(items);
        setMore(items.length === 20);
      })
      .catch((reason: unknown) => {
        console.error("Could not load chats.", reason);
        if (active)
          setError("Could not load chats. Please refresh and try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function loadMore() {
    setLoading(true);
    try {
      const items = await listServiceConversations(conversations.length);
      setConversations((current) => [...current, ...items]);
      setMore(items.length === 20);
    } catch (reason) {
      console.error("Could not load more chats.", reason);
      setError("Could not load more chats. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!serviceChatEnabled) return <p>Chat is not available yet.</p>;
  return (
    <section className="space-y-3">
      <h2 className="font-heading text-xl font-bold">Service chats</h2>
      <p className="text-sm text-muted">Chats are available for seven days.</p>
      {error && (
        <p role="alert" className="text-sm text-tertiary">
          {error}
        </p>
      )}
      {!loading && !error && conversations.length === 0 && (
        <p className="rounded-2xl bg-background p-5 text-sm text-muted">
          No conversations yet.
        </p>
      )}
      <div className="max-h-64 space-y-2 overflow-y-auto lg:max-h-[65vh]">
        {conversations.map((conversation) => (
          <Link
            key={conversation.id}
            href={`/seller/chat/${encodeURIComponent(conversation.id)}`}
            aria-current={conversation.id === selectedId ? "page" : undefined}
            className={`block rounded-2xl border p-3 transition-colors hover:border-primary ${
              conversation.id === selectedId
                ? "border-primary bg-surface"
                : "border-border bg-background"
            }`}
          >
            <p className="truncate font-semibold">
              {conversation.listing_title}
            </p>

            <div className="mt-1.5 flex items-center justify-between gap-3 text-muted">
              <div className="flex min-w-0 items-center gap-1.5 text-sm">
                <User className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{conversation.customer_name}</span>
              </div>

              <div className="flex shrink-0 items-center gap-1 text-xs opacity-70">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <RelativeTime value={conversation.updated_at} />
              </div>
            </div>
          </Link>
        ))}
      </div>
      {more && (
        <button
          type="button"
          disabled={loading}
          onClick={loadMore}
          className="min-h-11 rounded-xl border border-border bg-background px-4 text-sm font-semibold"
        >
          Load more
        </button>
      )}
      {loading && <p className="text-sm text-muted">Loading chats...</p>}
    </section>
  );
}
