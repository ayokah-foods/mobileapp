"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import axios from "axios";
import { MoreVertical, Paperclip, Receipt, X } from "lucide-react";
import { ChatAttachment } from "@/components/chat/ChatAttachment";
import { RelativeTime } from "@/components/common/RelativeTime";
import {
  getServiceConversation,
  openServiceChatSocket,
  sendServiceMessage,
  sendServiceAttachment,
  serviceChatEnabled,
  type ServiceConversation,
  type ServiceMessage,
} from "@/services/serviceChat";
import { getAuthSession } from "@/services/authSession";
import { prepareChatSendSound } from "@/services/chatSendSound";
import {
  bindChatAccount,
  bindChatGuest,
  PUSH_CHANGE_EVENT,
  PUSH_PREFERENCE_KEY,
  PUSH_TOKEN_KEY,
} from "@/services/serviceChatNotifications";

export function ServiceConversationView({ id, seller = false, onConversation, onOpenDetails, onDealEvent }: {
  id: string;
  seller?: boolean;
  onConversation?: (conversation: ServiceConversation) => void;
  onOpenDetails?: () => void;
  onDealEvent?: () => void;
}) {
  const [conversation, setConversation] = useState<ServiceConversation | null>(null);
  const [messages, setMessages] = useState<ServiceMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const closed = Boolean(conversation?.closed_at) || messages.some((message) => message.kind === "booking_completed" || message.kind === "booking_refunded");
  const fileInput = useRef<HTMLInputElement>(null);
  const position = useRef(0);
  const pending = useRef<{ body: string; file: File | null; id: string } | null>(null);

  useEffect(() => {
    if (!serviceChatEnabled || seller || !conversation) return;
    let active = true;
    async function bind() {
      try {
        await bindChatGuest(id);
      } catch (reason) {
        if (axios.isAxiosError(reason) && reason.response?.status === 404) {
          const session = await getAuthSession();
          const token = window.localStorage.getItem(PUSH_TOKEN_KEY);
          if (session?.user?.id && token && window.localStorage.getItem(PUSH_PREFERENCE_KEY) === "enabled") {
            try {
              await bindChatAccount(token);
              return;
            } catch (accountError) {
              reason = accountError;
            }
          }
        }
        console.error("Could not enable chat notifications.", reason);
        if (active) setError("Chat notifications could not be enabled. Check notification settings.");
      }
    }
    void bind();
    window.addEventListener(PUSH_CHANGE_EVENT, bind);
    return () => {
      active = false;
      window.removeEventListener(PUSH_CHANGE_EVENT, bind);
    };
  }, [conversation, id, seller]);

  useEffect(() => {
    if (!serviceChatEnabled) return;
    let active = true;
    let socket: WebSocket | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;

    async function connect() {
      try {
        const details = await getServiceConversation(id);
        if (!active) return;
        setConversation(details);
        onConversation?.(details);
        socket = await openServiceChatSocket(id, position.current);
        if (!active) {
          socket.close();
          return;
        }
        socket.onmessage = (event) => {
          try {
            const payload = JSON.parse(String(event.data)) as { type: string; message?: ServiceMessage };
            if (payload.type === "ready") {
              attempts = 0;
              setConnected(true);
              setError("");
            } else if (payload.type === "message" && payload.message) {
              const message = payload.message;
              if (message.position <= position.current) return;
              position.current = message.position;
              setMessages((current) => [...current, message]);
              if (message.kind && message.kind !== "text") onDealEvent?.();
            }
          } catch (reason) {
            console.error("Invalid chat event.", reason);
            setError("A chat update could not be read. Reconnecting...");
            socket?.close();
          }
        };
        socket.onclose = () => {
          if (!active) return;
          setConnected(false);
          setError("Connection lost. Reconnecting...");
          retry = setTimeout(connect, Math.min(1000 * 2 ** attempts++, 30000));
        };
      } catch (reason) {
        if (!active) return;
        if (axios.isAxiosError(reason) && reason.response?.status === 404) {
          setError("This chat is unavailable or has expired. Chats are available for seven days.");
          return;
        }
        console.error("Could not connect to chat.", reason);
        setError("Could not connect to chat. Retrying...");
        retry = setTimeout(connect, Math.min(1000 * 2 ** attempts++, 30000));
      }
    }

    void connect();
    return () => {
      active = false;
      if (retry) clearTimeout(retry);
      socket?.close();
    };
  }, [id, onConversation, onDealEvent]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = body.trim();
    if ((!text && !file) || sending || !connected) return;
    if (!pending.current || pending.current.body !== text || pending.current.file !== file) {
      pending.current = { body: text, file, id: crypto.randomUUID() };
    }
    const playSendSound = prepareChatSendSound();
    setSending(true);
    try {
      if (file) await sendServiceAttachment(id, file, text, pending.current.id);
      else await sendServiceMessage(id, text, pending.current.id);
      pending.current = null;
      setBody("");
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      void playSendSound().catch((reason: unknown) => {
        console.warn("Could not play chat send sound.", reason);
      });
    } catch (reason) {
      console.error("Could not send chat message.", reason);
      setError(axios.isAxiosError(reason) && typeof reason.response?.data?.detail === "string"
        ? reason.response.data.detail
        : "Message not sent. Please retry.");
    } finally {
      setSending(false);
    }
  }

  if (!serviceChatEnabled) return <p>Chat is not available yet.</p>;

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-3xl border border-border bg-background p-4 shadow-sm sm:p-6">
      <header>
        {onOpenDetails && <button type="button" onClick={onOpenDetails} aria-label="Chat details and booking" className="float-right flex h-11 w-11 items-center justify-center rounded-xl bg-surface lg:hidden"><MoreVertical size={20} aria-hidden="true" /></button>}
        <Link href={seller ? "/seller/chat" : "/chat"} className="text-sm font-semibold text-primary">
          All chats
        </Link>
        <h1 className="mt-2 font-heading text-xl font-bold">{conversation?.listing_title ?? "Service chat"}</h1>
        <p className="text-xs text-muted">{connected ? "Connected" : "Connecting"} · Chats last seven days</p>
      </header>
      <div aria-live="polite" className="flex min-h-64 max-h-[55vh] flex-col gap-3 overflow-y-auto rounded-2xl bg-surface p-3">
        {messages.map((message) => {
          const own = message.sender === (seller ? "seller" : "customer");
          if (message.kind && message.kind !== "text") {
            return (
              <div key={message.id} className="mx-auto flex max-w-[90%] flex-col items-center gap-1 rounded-2xl border border-primary/30 bg-background px-4 py-3 text-center">
                <p className="flex items-center gap-2 text-sm font-semibold text-primary"><Receipt size={16} aria-hidden="true" />{message.body}</p>
                {onOpenDetails && ["price_offer", "price_accepted", "booking_created"].includes(message.kind) && (
                  <button type="button" onClick={onOpenDetails} className="text-xs font-semibold underline lg:hidden">View details</button>
                )}
                <RelativeTime value={message.created_at} className="block text-xs text-muted" />
              </div>
            );
          }
          return (
            <div key={message.id} className={`max-w-[85%] rounded-2xl px-4 py-3 ${own ? "ml-auto bg-primary text-primary-foreground" : "mr-auto border border-border bg-background"}`}>
              <p className="whitespace-pre-wrap wrap-break-word text-sm">{message.body}</p>
              <ChatAttachment conversationId={id} message={message} />
              <RelativeTime value={message.created_at} className="mt-1 block text-xs opacity-70" />
            </div>
          );
        })}
      </div>
      {error && <p role="alert" className="text-sm text-tertiary">{error}</p>}
      {closed ? (
        <p className="rounded-xl bg-surface px-3 py-3 text-center text-sm text-muted">This booking is finished, so the chat is closed.</p>
      ) : (
        <>
      {file && <div className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-sm"><Paperclip size={16} aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{file.name}</span><button type="button" disabled={sending} onClick={() => { setFile(null); if (fileInput.current) fileInput.current.value = ""; }} aria-label="Remove attachment"><X size={18} aria-hidden="true" /></button></div>}
      <form onSubmit={send} className="flex items-end gap-2">
        <input ref={fileInput} type="file" accept=".jpg,.jpeg,.png,.gif,.webp,.mp4,.mov,.webm,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt" className="hidden" onChange={(event) => {
          const selected = event.target.files?.[0];
          if (!selected) return;
          if (selected.size > 50 * 1024 * 1024 || selected.size === 0) {
            setError("Attachments must be between 1 byte and 50 MB.");
            event.target.value = "";
            return;
          }
          setError("");
          setFile(selected);
        }} />
        <button type="button" disabled={sending} onClick={() => fileInput.current?.click()} aria-label="Attach a file" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-primary disabled:opacity-60"><Paperclip size={20} aria-hidden="true" /></button>
        <label className="flex-1">
          <span className="sr-only">Message</span>
          <textarea disabled={sending} value={body} onChange={(event) => setBody(event.target.value)} onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (connected && !sending && (body.trim() || file)) event.currentTarget.form?.requestSubmit();
            }
          }} maxLength={5000} rows={1} placeholder="Write a message" className="block h-11 w-full resize-none rounded-xl border border-border bg-background p-3 text-sm" />
        </label>
        <button type="submit" disabled={!connected || sending || (!body.trim() && !file)} className="min-h-11 rounded-xl bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-60">
          {sending ? "Sending..." : "Send"}
        </button>
      </form>
        </>
      )}
    </section>
  );
}
