"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { useMarketplaceCommerce } from "@/hooks/useMarketplaceCommerce";
import { getServiceConversation, listServiceConversations, savedGuestConversationIds, serviceChatEnabled, type ServiceConversation } from "@/services/serviceChat";

export function ChatInbox({ selectedId, basePath = "/chat" }: { selectedId?: string; basePath?: string }) {
  const router = useRouter();
  const { currentUser } = useMarketplaceCommerce();
  const [chats, setChats] = useState<ServiceConversation[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [accountOffset, setAccountOffset] = useState(0);
  const [more, setMore] = useState(false);

  useEffect(() => {
    if (!serviceChatEnabled) return;
    if (currentUser?.role === "seller") {
      router.replace("/seller/chat");
      return;
    }
    let active = true;
    async function load() {
      try {
        const guestChats = await Promise.all(savedGuestConversationIds().map(async (id) => {
          try {
            return await getServiceConversation(id);
          } catch (reason) {
            if (axios.isAxiosError(reason) && reason.response?.status === 404) return null;
            throw reason;
          }
        }));
        let accountChats: ServiceConversation[] = [];
        if (currentUser) {
          try {
            accountChats = await listServiceConversations();
          } catch (reason) {
            console.error("Could not load account chats.", reason);
            if (active) setError(
              axios.isAxiosError(reason) && reason.response?.status === 403
                ? "Verify your email to see account chats. Chats on this device are shown below."
                : "Could not load account chats. Chats on this device are shown below.",
            );
          }
        }
        const unique = new Map<string, ServiceConversation>();
        for (const chat of [...accountChats, ...guestChats]) if (chat) unique.set(chat.id, chat);
        if (active) {
          setChats([...unique.values()].sort((a, b) => b.updated_at.localeCompare(a.updated_at)));
          setAccountOffset(accountChats.length);
          setMore(accountChats.length === 20);
        }
      } catch (reason) {
        console.error("Could not load service chats.", reason);
        if (active) setError("Could not load your chats. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [currentUser, router]);

  async function loadMore() {
    setLoading(true);
    try {
      const items = await listServiceConversations(accountOffset);
      setChats((current) => {
        const unique = new Map(current.map((chat) => [chat.id, chat]));
        for (const chat of items) unique.set(chat.id, chat);
        return [...unique.values()].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      });
      setAccountOffset((offset) => offset + items.length);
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
      <h1 className="font-heading text-xl font-bold">Your chats</h1>
      <p className="text-sm text-muted">Chats are available for seven days.</p>
      {error && <p role="alert" className="text-sm text-tertiary">{error}</p>}
      {!loading && !error && chats.length === 0 && <p className="rounded-2xl bg-surface p-3 text-sm text-muted">No active chats on this device. To recover a chat, return to its service listing and use the same email.</p>}
      <div className="max-h-64 space-y-2 overflow-y-auto lg:max-h-[65vh]">
      {chats.map((chat) => (
        <Link key={chat.id} href={`${basePath}/${encodeURIComponent(chat.id)}`} aria-current={chat.id === selectedId ? "page" : undefined} className={`block rounded-2xl border p-3 text-sm font-semibold hover:border-primary ${chat.id === selectedId ? "border-primary bg-surface" : "border-border bg-background"}`}>
          {chat.listing_title}
        </Link>
      ))}
      </div>
      {more && <button type="button" disabled={loading} onClick={loadMore} className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold">Load more</button>}
      {loading && <p className="text-sm text-muted">Loading chats...</p>}
    </section>
  );
}
