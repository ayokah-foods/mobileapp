"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { MessageCircle, X } from "lucide-react";
import { useMarketplaceCommerce } from "@/hooks/useMarketplaceCommerce";
import { startServiceChat, verifyServiceChat } from "@/services/serviceChat";

function errorText(error: unknown) {
  if (axios.isAxiosError(error) && typeof error.response?.data?.detail === "string") {
    return error.response.data.detail;
  }
  return "Could not start the chat. Please try again.";
}

export function StartServiceChat({ listingId }: { listingId: number }) {
  const router = useRouter();
  const { currentUser } = useMarketplaceCommerce();
  const chatBase = currentUser?.role === "customer" ? "/account/chat" : "/chat";
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [recoveryId, setRecoveryId] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const formContainer = useRef<HTMLDivElement>(null);

  function openChat() {
    setOpen(true);
    requestAnimationFrame(() => formContainer.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (recoveryId) {
        const id = await verifyServiceChat(listingId, recoveryId, email, code);
        router.push(`${chatBase}/${encodeURIComponent(id)}`);
        return;
      }
      const result = await startServiceChat({ listing_id: listingId, name, email, phone });
      if (result.conversation) {
        router.push(`${chatBase}/${encodeURIComponent(result.conversation.id)}`);
      } else if (result.verification_required && result.recovery_id) {
        setRecoveryId(result.recovery_id);
      } else {
        throw new Error("The chat service returned an invalid response.");
      }
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={formContainer} className="mt-5 rounded-2xl border border-border bg-surface p-4">
      {!open ? (
        <>
        <button
          type="button"
          onClick={openChat}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
        >
          <MessageCircle size={19} aria-hidden="true" />
          Chat with the seller
        </button>
        <button type="button" onClick={openChat} className="fixed bottom-[calc(env(safe-area-inset-bottom)+9rem)] right-4 z-40 flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-lg md:hidden">
          <MessageCircle size={18} aria-hidden="true" />
          Chat with seller
        </button>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold">
              {recoveryId ? "Recover your chat" : "Chat with the seller"}
            </h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat form">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <p className="text-sm text-muted">
            {recoveryId
              ? "Enter the eight-digit code sent to your email."
              : "No sign-in needed. Chats are available for seven days."}
          </p>
          {recoveryId ? (
            <label className="block text-sm font-medium">
              Email code
              <input value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" pattern="[0-9]{8}" required autoComplete="one-time-code" className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-3" />
            </label>
          ) : (
            <>
              <label className="block text-sm font-medium">
                Name
                <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={200} autoComplete="name" className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-3" />
              </label>
              <label className="block text-sm font-medium">
                Email
                <input value={email} onChange={(event) => setEmail(event.target.value)} required type="email" autoComplete="email" className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-3" />
              </label>
              <label className="block text-sm font-medium">
                Phone
                <input value={phone} onChange={(event) => setPhone(event.target.value)} required type="tel" maxLength={30} autoComplete="tel" className="mt-1 min-h-11 w-full rounded-xl border border-border bg-background px-3" />
              </label>
            </>
          )}
          {error && <p role="alert" className="text-sm text-tertiary">{error}</p>}
          <button type="submit" disabled={busy} className="min-h-11 w-full rounded-xl bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-60">
            {busy ? "Please wait..." : recoveryId ? "Verify and continue" : "Continue to chat"}
          </button>
        </form>
      )}
    </div>
  );
}
