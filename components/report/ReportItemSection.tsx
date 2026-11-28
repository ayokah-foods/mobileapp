"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  Link2,
  Mail,
  MessageCircle,
  PackageSearch,
  Send,
  ShieldAlert,
  Store,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  submitItemReport,
  type ReportReasonCode,
} from "@/services/reports";
import { buildWhatsAppSupportUrl } from "@/lib/whatsappSupport";

const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface ReasonOption {
  code: ReportReasonCode;
  title: string;
  description: string;
}

const REPORT_REASONS: ReasonOption[] = [
  {
    code: "expired_or_unsafe_food",
    title: "Expired, spoiled, or unsafe consumable",
    description:
      "Missing expiry details, unsealed packaging, or food safety concern.",
  },
  {
    code: "counterfeit_or_misleading",
    title: "Counterfeit or misleading listing",
    description:
      "Product images, weight, ingredients, or origin do not match what is advertised.",
  },
  {
    code: "prohibited_or_restricted",
    title: "Prohibited or restricted item",
    description:
      "Item violates Àyòkáh policies, UK/local laws, or customs restrictions.",
  },
  {
    code: "wrong_category_or_pricing",
    title: "Wrong category or deceptive pricing",
    description:
      "Listed in an unrelated category or displays misleading unit prices.",
  },
  {
    code: "offensive_or_inappropriate",
    title: "Offensive or inappropriate content",
    description:
      "Abusive language, graphic imagery, or intellectual property infringement.",
  },
  {
    code: "suspected_scam_or_fraud",
    title: "Suspected scam or off-platform payment",
    description:
      "Seller asks for direct transfers outside Àyòkáh or shows fraudulent activity.",
  },
  {
    code: "other",
    title: "Other listing issue",
    description: "Any other safety, quality, or policy concern.",
  },
];

export function ReportItemSection() {
  const searchParams = useSearchParams();

  const initialItem =
    searchParams.get("item") || searchParams.get("id") || "";
  const initialUrl = searchParams.get("url") || "";
  const initialSeller = searchParams.get("seller") || "";
  const initialItemId = searchParams.get("id") || undefined;

  const [itemReference, setItemReference] = useState(initialItem);
  const [itemUrl, setItemUrl] = useState(initialUrl);
  const [sellerName, setSellerName] = useState(initialSeller);
  const [reason, setReason] = useState<ReportReasonCode>(
    "expired_or_unsafe_food"
  );
  const [details, setDetails] = useState("");
  const [reporterEmail, setReporterEmail] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [evidencePreviewUrl, setEvidencePreviewUrl] = useState<string | null>(
    null
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const selectedReasonLabel =
    REPORT_REASONS.find((r) => r.code === reason)?.title || reason;

  const whatsappUrl = buildWhatsAppSupportUrl({
    pathname: "/report-item",
    pageTitle: "Report an Item — Trust & Safety",
    product: itemReference.trim()
      ? {
          title: `${itemReference.trim()} (${selectedReasonLabel})`,
          sku: initialItemId,
        }
      : null,
  });

  // Revoke object URL on unmount to avoid memory leaks
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const clearEvidenceFile = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setEvidenceFile(null);
    setEvidencePreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleEvidenceFileChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrorMessage("Please upload a JPG, PNG, or WebP photo.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_EVIDENCE_BYTES) {
      setErrorMessage("Photo must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const previewUrl = URL.createObjectURL(file);
    previewUrlRef.current = previewUrl;

    setErrorMessage(null);
    setEvidenceFile(file);
    setEvidencePreviewUrl(previewUrl);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!itemReference.trim()) {
      setErrorMessage("Enter the product name, SKU, or listing ID.");
      return;
    }

    if (details.trim().length < 15) {
      setErrorMessage(
        "Please describe the issue in at least 15 characters so our team can investigate."
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitItemReport({
        item_reference: itemReference.trim(),
        item_url: itemUrl.trim() || undefined,
        seller_name: sellerName.trim() || undefined,
        reason,
        details: details.trim(),
        reporter_email: reporterEmail.trim() || undefined,
        evidence_image: evidenceFile,
      });

      const refCode =
        response?.reference_code ||
        (response?.id ? `RPT-${response.id}` : "RPT-RECEIVED");
      setSubmittedRef(refCode);
      toast.success("Report submitted to Trust & Safety.");
    } catch (error: unknown) {
      console.error("Failed to submit item report.", error);
      setErrorMessage(
        "We couldn't submit your report right now. Please retry or send it directly via WhatsApp Care."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedRef(null);
    setErrorMessage(null);
    setDetails("");
    clearEvidenceFile();
  };

  return (
    <div className="w-full">
      {/* Branded Header Strip */}
      <section className="ayokah-hero-surface w-full">
        <div className="ayokah-kente-strip" aria-hidden="true" />
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-tertiary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-tertiary">
            <ShieldAlert size={14} aria-hidden="true" />
            Trust &amp; Safety
          </span>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Report an Item
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">
            Help keep Àyòkáh safe and authentic. Flag counterfeit, expired,
            damaged, misleading, or policy-violating listings for our moderation
            team to review within 24 hours.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        {submittedRef ? (
          /* Confirmation Card */
          <div
            role="status"
            className="rounded-2xl border border-primary bg-surface p-6 sm:p-8 text-center"
          >
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <CheckCircle2 size={28} aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-heading text-2xl font-bold text-foreground">
              Report received
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Thank you for helping protect the Àyòkáh community. Our Trust
              &amp; Safety team will review this listing and take action if it
              violates marketplace standards.
            </p>

            <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-semibold text-foreground">
              <span>Case Reference:</span>
              <span className="text-primary">{submittedRef}</span>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-11 items-center rounded-xl border border-border bg-background px-5 text-sm font-semibold text-foreground hover:bg-surface touch-manipulation"
              >
                Report another item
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
          /* Main Report Form */
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 rounded-2xl border border-border bg-background p-5 sm:p-8"
          >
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

            {/* 1. Listing Details */}
            <fieldset className="space-y-4">
              <legend className="font-heading text-base font-bold text-foreground sm:text-lg">
                1. Listing Information
              </legend>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="report-item-ref"
                    className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                  >
                    Product Name or ID <span className="text-tertiary">*</span>
                  </label>
                  <div className="relative mt-1.5 flex items-center">
                    <PackageSearch
                      size={17}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 text-muted"
                    />
                    <input
                      id="report-item-ref"
                      type="text"
                      required
                      value={itemReference}
                      onChange={(e) => setItemReference(e.target.value)}
                      placeholder="e.g. Smoked Catfish 500g or #1042"
                      className="min-h-11 w-full rounded-xl border border-border bg-background pl-10 pr-3.5 text-base sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="report-seller-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                  >
                    Store / Seller Name (Optional)
                  </label>
                  <div className="relative mt-1.5 flex items-center">
                    <Store
                      size={17}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 text-muted"
                    />
                    <input
                      id="report-seller-name"
                      type="text"
                      value={sellerName}
                      onChange={(e) => setSellerName(e.target.value)}
                      placeholder="e.g. Eko Heritage Foods"
                      className="min-h-11 w-full rounded-xl border border-border bg-background pl-10 pr-3.5 text-base sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="report-item-url"
                  className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                >
                  Product Link (Optional)
                </label>
                <div className="relative mt-1.5 flex items-center">
                  <Link2
                    size={17}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 text-muted"
                  />
                  <input
                    id="report-item-url"
                    type="url"
                    value={itemUrl}
                    onChange={(e) => setItemUrl(e.target.value)}
                    placeholder="https://ayokah.co.uk/products/..."
                    className="min-h-11 w-full rounded-xl border border-border bg-background pl-10 pr-3.5 text-base sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            </fieldset>

            {/* 2. Reason Selection */}
            <fieldset className="space-y-3 border-t border-border pt-6">
              <legend className="font-heading text-base font-bold text-foreground sm:text-lg">
                2. Why are you reporting this item?{" "}
                <span className="text-tertiary">*</span>
              </legend>

              <div className="grid grid-cols-1 gap-2.5">
                {REPORT_REASONS.map((option) => {
                  const selected = reason === option.code;
                  return (
                    <label
                      key={option.code}
                      className={[
                        "flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors touch-manipulation",
                        selected
                          ? "border-primary bg-primary/10"
                          : "border-border bg-surface/50 hover:bg-surface",
                      ].join(" ")}
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        value={option.code}
                        checked={selected}
                        onChange={() => setReason(option.code)}
                        className="mt-1 size-4 accent-primary shrink-0"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-foreground">
                          {option.title}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted">
                          {option.description}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* 3. Details, Email & Damaged Item Photo Upload */}
            <fieldset className="space-y-4 border-t border-border pt-6">
              <legend className="font-heading text-base font-bold text-foreground sm:text-lg">
                3. Additional Details &amp; Photo Evidence
              </legend>

              <div>
                <label
                  htmlFor="report-details"
                  className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                >
                  What happened? <span className="text-tertiary">*</span>
                </label>
                <textarea
                  id="report-details"
                  rows={4}
                  required
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Share specific details (e.g. damaged packaging, spoiled item, mismatched weight, restricted ingredient, or misleading claim)..."
                  className="mt-1.5 w-full rounded-xl border border-border bg-background p-3.5 text-base sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="report-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                  >
                    Your Email (Optional for updates)
                  </label>
                  <div className="relative mt-1.5 flex items-center">
                    <Mail
                      size={17}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 text-muted"
                    />
                    <input
                      id="report-email"
                      type="email"
                      value={reporterEmail}
                      onChange={(e) => setReporterEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="min-h-11 w-full rounded-xl border border-border bg-background pl-10 pr-3.5 text-base sm:text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="report-evidence-file"
                    className="block text-xs font-semibold uppercase tracking-wider text-foreground"
                  >
                    Photo of Damaged / Reported Item (Optional)
                  </label>

                  <input
                    ref={fileInputRef}
                    id="report-evidence-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleEvidenceFileChange}
                    className="sr-only"
                  />

                  {evidenceFile && evidencePreviewUrl ? (
                    <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-primary bg-primary/5 p-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={evidencePreviewUrl}
                        alt="Selected damaged or reported item preview"
                        className="size-14 shrink-0 rounded-lg border border-border object-cover bg-surface"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {evidenceFile.name}
                        </p>
                        <p className="text-[11px] text-muted">
                          {(evidenceFile.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={clearEvidenceFile}
                        aria-label="Remove uploaded photo"
                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted hover:text-tertiary touch-manipulation"
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-1.5 flex min-h-14 w-full items-center gap-3 rounded-xl border border-dashed border-border bg-surface/60 px-3.5 py-2.5 text-left transition-colors hover:border-primary hover:bg-surface touch-manipulation"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <ImagePlus size={18} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold text-foreground">
                          Upload or take a photo
                        </span>
                        <span className="block text-[11px] text-muted">
                          JPG, PNG, or WebP up to 5 MB
                        </span>
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </fieldset>

            {/* Actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground hover:bg-background touch-manipulation"
              >
                <MessageCircle size={17} className="text-primary" />
                <span>Send photo via WhatsApp</span>
              </a>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-wait disabled:opacity-60 touch-manipulation"
              >
                <Send size={17} aria-hidden="true" />
                <span>{submitting ? "Submitting report…" : "Submit Report"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
} 
