"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  HelpCircle,
  Mail,
  MessageCircle,
  Phone,
  Send,
  ShieldAlert,
  Sparkles,
  User,
} from "lucide-react";
import toast from "react-hot-toast";

import { buildWhatsAppSupportUrl } from "@/lib/whatsappSupport";
import { ContactTopic, submitContactInquiry } from "@/services/contact";

const SUPPORT_EMAIL = "support@ayokah.co.uk";
const SUPPORT_PHONE_DISPLAY = "+234 901 895 4943";
const SUPPORT_WHATSAPP_NUMBER = "2349018954943";

const TOPIC_OPTIONS: Array<{ value: ContactTopic; label: string }> = [
  { value: "order_support", label: "Order & Delivery Support" },
  { value: "seller_onboarding", label: "Seller Store & Onboarding" },
  { value: "rider_logistics", label: "Rider & Courier Logistics" },
  { value: "payments_refunds", label: "Payments, Payouts & Refunds" },
  { value: "partnership", label: "Business & Brand Partnership" },
  { value: "general", label: "General Inquiry" },
];

export function ContactUsSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState<ContactTopic>("order_support");
  const [orderReference, setOrderReference] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [ticketRef, setTicketRef] = useState<string | null>(null);

  const whatsappUrl = buildWhatsAppSupportUrl(
    {
      pathname: "/contact",
      pageTitle: "Contact Àyòkáh Support",
    },
    SUPPORT_WHATSAPP_NUMBER
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage("Please enter your full name.");
      return;
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (!subject.trim()) {
      setErrorMessage("Please add a short subject for your message.");
      return;
    }

    if (message.trim().length < 15) {
      setErrorMessage("Please write at least 15 characters so we can assist you.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitContactInquiry({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        topic,
        order_reference: orderReference.trim() || undefined,
        subject: subject.trim(),
        message: message.trim(),
      });

      const reference =
        response?.ticket_reference ||
        (response?.id ? `AYK-${response.id}` : "AYK-RECEIVED");
      setTicketRef(reference);
      toast.success("Message sent to Àyòkáh Support.");
    } catch (error: unknown) {
      console.error("Could not submit contact inquiry.", error);
      setErrorMessage(
        "We could not send your message right now. Please retry or chat with us on WhatsApp."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setTicketRef(null);
    setErrorMessage(null);
    setSubject("");
    setOrderReference("");
    setMessage("");
  };

  return (
    <div className="w-full bg-background text-foreground">
      {/* ==================== HERO HEADER ==================== */}
      <section className="ayokah-about-hero relative overflow-hidden">
        <div className="ayokah-kente-strip" aria-hidden="true" />
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
           
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            We&apos;re here to <span className="text-primary">help.</span>
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Have a question about an order, setting up your store, or partnering
            with Àyòkáh? Reach out directly—our team responds within one
            working day.
          </p>
        </div>
      </section>

      {/* ==================== MAIN CONTENT GRID ==================== */}
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Direct Support Channels & Registered Office */}
          <aside
            aria-label="Direct contact channels"
            className="space-y-4 lg:col-span-5"
          >
            {/* Instant WhatsApp Care Card */}
            <div className="rounded-3xl border border-primary/30 bg-surface p-6">
              <div className="flex items-start gap-3.5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                  <MessageCircle size={20} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    Fastest Response
                  </span>
                  <h2 className="mt-0.5 font-heading text-lg font-bold text-foreground">
                    WhatsApp Customer Care
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                    Chat directly with support for live order updates, delivery
                    help, or quick seller questions.
                  </p>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
                  >
                    <MessageCircle size={17} aria-hidden="true" />
                    <span>Chat on WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Email & Phone Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <div className="rounded-2xl border border-border bg-background p-5">
                <div className="flex items-start gap-3.5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Mail size={19} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-heading text-sm font-bold text-foreground">
                      Email Support
                    </h3>
                    <p className="mt-0.5 text-xs text-muted">
                      Orders, merchant onboarding &amp; formal inquiries
                    </p>
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="mt-2 inline-block break-all text-sm font-semibold text-primary hover:underline"
                    >
                      {SUPPORT_EMAIL}
                    </a>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-background p-5">
                <div className="flex items-start gap-3.5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                    <Phone size={19} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-heading text-sm font-bold text-foreground">
                      Phone &amp; Dispatch Line
                    </h3>
                    <p className="mt-0.5 text-xs text-muted">
                      Direct support desk during business hours
                    </p>
                    <a
                      href="tel:+2349018954943"
                      className="mt-2 inline-block text-sm font-semibold text-foreground hover:text-primary"
                    >
                      {SUPPORT_PHONE_DISPLAY}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Support Hours & Registered Office (Text-only, no map embed) */}
            <div className="rounded-2xl border border-border bg-surface p-5 space-y-4">
              <div className="flex items-start gap-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Clock size={19} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-heading text-sm font-bold text-foreground">
                    Support &amp; Dispatch Hours
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Monday – Friday: 9:00 AM – 6:00 PM (UK / WAT)
                    <br />
                    Saturday: 10:00 AM – 4:00 PM (Scheduled deliveries)
                  </p>
                </div>
              </div>


            </div>

            {/* Self-Service Quick Links */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                href="/faq"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 text-xs font-semibold text-foreground hover:bg-surface touch-manipulation"
              >
                <HelpCircle size={15} className="text-primary" />
                <span>Browse FAQs</span>
              </Link>
              <Link
                href="/report-item"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 text-xs font-semibold text-foreground hover:bg-surface touch-manipulation"
              >
                <ShieldAlert size={15} className="text-tertiary" />
                <span>Report an Item</span>
              </Link>
            </div>
          </aside>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-7">
            {ticketRef ? (
              <div
                role="status"
                className="rounded-3xl border border-primary bg-surface p-6 text-center sm:p-10"
              >
                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <CheckCircle2 size={28} aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-heading text-2xl font-bold text-foreground">
                  Message received
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                  Thank you for contacting Àyòkáh. A member of our support team
                  will reply to <span className="font-semibold text-foreground">{email}</span> shortly.
                </p>

                <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-semibold text-foreground">
                  <span>Ticket Reference:</span>
                  <span className="text-primary">{ticketRef}</span>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex min-h-11 items-center rounded-xl border border-border bg-background px-5 text-sm font-semibold text-foreground hover:bg-surface touch-manipulation"
                  >
                    Send another message
                  </button>
                  <Link
                    href="/"
                    className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 touch-manipulation"
                  >
                    Back to Marketplace
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="space-y-5 rounded-3xl border border-border bg-background p-5 shadow-xs sm:p-8"
              >
                <div>
                  <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl">
                    Send us a message
                  </h2>
                  <p className="mt-1 text-xs text-muted sm:text-sm">
                    Fill out the form below and we&apos;ll route your inquiry to
                    the right team.
                  </p>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-tertiary bg-tertiary/10 p-3.5 text-sm text-tertiary"
                  >
                    <AlertTriangle
                      size={18}
                      aria-hidden="true"
                      className="mt-0.5 shrink-0"
                    />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                    >
                      Full Name <span className="text-tertiary">*</span>
                    </label>
                    <div className="relative mt-1.5 flex items-center">
                      <User
                        size={17}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3.5 text-muted"
                      />
                      <input
                        id="contact-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Adaeze Okafor"
                        className="min-h-11 w-full rounded-xl border border-border bg-background pl-10 pr-3.5 text-base sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                    >
                      Email Address <span className="text-tertiary">*</span>
                    </label>
                    <div className="relative mt-1.5 flex items-center">
                      <Mail
                        size={17}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3.5 text-muted"
                      />
                      <input
                        id="contact-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="min-h-11 w-full rounded-xl border border-border bg-background pl-10 pr-3.5 text-base sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-topic"
                      className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                    >
                      Topic <span className="text-tertiary">*</span>
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value as ContactTopic)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-base sm:text-sm text-foreground focus:border-primary focus:outline-none"
                    >
                      {TOPIC_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                    >
                      Phone / WhatsApp (Optional)
                    </label>
                    <div className="relative mt-1.5 flex items-center">
                      <Phone
                        size={17}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3.5 text-muted"
                      />
                      <input
                        id="contact-phone"
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+44 7400 123456"
                        className="min-h-11 w-full rounded-xl border border-border bg-background pl-10 pr-3.5 text-base sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                    >
                      Subject <span className="text-tertiary">*</span>
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="How can we help?"
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-base sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-order-ref"
                      className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                    >
                      Order / Store Ref (Optional)
                    </label>
                    <input
                      id="contact-order-ref"
                      type="text"
                      value={orderReference}
                      onChange={(e) => setOrderReference(e.target.value)}
                      placeholder="e.g. #AYK-2048"
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-base sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                  >
                    Message <span className="text-tertiary">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us more about your question, order, or business..."
                    className="mt-1.5 w-full rounded-xl border border-border bg-background p-3.5 text-base sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted">
                    Protected by Àyòkáh{" "}
                    <Link
                      href="/privacy"
                      className="font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </p>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-wait disabled:opacity-60 touch-manipulation"
                  >
                    <Send size={17} aria-hidden="true" />
                    <span>{submitting ? "Sending…" : "Send Message"}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
