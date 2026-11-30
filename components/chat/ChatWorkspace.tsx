"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CalendarClock, MessageCircle, X } from "lucide-react";
import { RelativeTime } from "@/components/common/RelativeTime";
import { ChatDealPanel } from "@/components/chat/ChatDealPanel";
import { ChatInbox } from "@/components/chat/ChatInbox";
import { SellerChatInbox } from "@/components/chat/SellerChatInbox";
import { ServiceConversationView } from "@/components/chat/ServiceConversationView";
import { serviceChatEnabled, type ServiceConversation } from "@/services/serviceChat";

function ChatDetailsDialog({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label="Chat details and booking" className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none rounded-t-3xl bg-background p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] text-foreground backdrop:bg-black/50 lg:hidden">
      <button type="button" aria-label="Close chat details" onClick={() => ref.current?.close()} className="float-right flex h-10 w-10 items-center justify-center rounded-xl bg-surface"><X size={20} aria-hidden="true" /></button>
      {children}
    </dialog>
  );
}

export function ChatWorkspace({ id, seller = false, basePath = "/chat" }: { id?: string; seller?: boolean; basePath?: string }) {
  const [conversation, setConversation] = useState<ServiceConversation | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [dealVersion, setDealVersion] = useState(0);
  const onDealEvent = useCallback(() => setDealVersion((value) => value + 1), []);

  if (!serviceChatEnabled) return <p>Chat is not available yet.</p>;

  const details = (
    <>
        <h2 className="font-heading text-lg font-bold">Chat details</h2>
        {id && conversation?.id === id ? (
          <div className="mt-3 space-y-3 text-sm">
            <div className="rounded-2xl bg-surface p-3">
              <p className="text-xs text-muted">Service</p>
              <p className="mt-1 font-semibold">{conversation.listing_title}</p>
              {seller && <p className="mt-1 text-muted">{conversation.customer_name}</p>}
            </div>
            <p className="flex items-center gap-2 text-muted">
              <CalendarClock size={16} aria-hidden="true" />
              Started <RelativeTime value={conversation.created_at} />
            </p>
            <p className="text-xs text-muted">Chats remain available for seven days.</p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">Select a chat to see its details.</p>
        )}
        {id && <ChatDealPanel conversationId={id} seller={seller} refreshKey={dealVersion} />}
    </>
  );

  return (
    <div className="mx-auto flex w-full max-w-screen-2xl flex-col gap-4 px-4 py-4 lg:flex-row lg:items-start lg:px-0">
      <aside aria-label="Conversation list" className={`${id ? "hidden lg:block" : ""} min-w-0 rounded-3xl border border-border bg-background p-4 lg:w-72 lg:shrink-0`}>
        {seller ? <SellerChatInbox selectedId={id} /> : <ChatInbox selectedId={id} basePath={basePath} />}
      </aside>
      <div className={`${id ? "" : "hidden lg:block"} min-w-0 flex-1`}>
        {id ? (
          <ServiceConversationView key={id} id={id} seller={seller} onConversation={setConversation} onDealEvent={onDealEvent} onOpenDetails={() => setDetailsOpen(true)} />
        ) : (
          <section className="flex min-h-64 flex-col items-center justify-center rounded-3xl border border-border bg-background p-6 text-center">
            <MessageCircle size={28} className="text-primary" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-bold">Select a conversation</h2>
            <p className="mt-1 text-sm text-muted">Choose a chat to see your messages.</p>
          </section>
        )}
      </div>
      <aside aria-label="Chat details and booking" className="hidden min-w-0 rounded-3xl border border-border bg-background p-4 lg:block lg:w-72 lg:shrink-0">
        {details}
      </aside>
      {id && detailsOpen && (
        <ChatDetailsDialog onClose={() => setDetailsOpen(false)}>{details}</ChatDetailsDialog>
      )}
    </div>
  );
}
