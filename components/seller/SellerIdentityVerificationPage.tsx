"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import axios from "axios";
import {
  BadgeCheck,
  Clock3,
  FileCheck2,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import {
  getMySellerVerificationDocumentLinks,
  getMySellerVerificationProfile,
  type SellerIdentityType,
  type SellerVerificationDocumentLinks,
  type SellerVerificationProfileResponse,
} from "@/services/sellerOnboarding";

const verificationStatus = {
  unsubmitted: {
    label: "Not submitted",
    className: "border-border bg-surface text-muted",
    description:
      "Identity documents have not been submitted for this seller profile.",
  },
  pending: {
    label: "Under review",
    className: "border-primary/20 bg-primary/10 text-primary",
    description:
      "Your documents are with our team for manual review. Your submitted details and documents are read-only here.",
  },
  approved: {
    label: "Verified",
    className: "border-primary/20 bg-primary/10 text-primary",
    description:
      "Your identity verification is complete. These submitted details and documents are available for reference only.",
  },
  rejected: {
    label: "Action required",
    className: "border-tertiary/20 bg-tertiary/10 text-tertiary",
    description:
      "The review team needs a change to your submission. Contact seller support for next steps.",
  },
} satisfies Record<
  SellerVerificationProfileResponse["verification_status"],
  { label: string; className: string; description: string }
>;

const identityTypeLabels: Record<SellerIdentityType, string> = {
  bvn: "Bank Verification Number (BVN)",
  passport: "Passport",
  national_id: "National identity card",
  drivers_license: "Driving licence",
  residence_permit: "Residence permit",
  other: "Other government ID",
};

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item: unknown) =>
          typeof item === "object" &&
          item !== null &&
          "msg" in item &&
          typeof item.msg === "string"
            ? item.msg
            : null,
        )
        .filter((message): message is string => Boolean(message));
      if (messages.length) return messages.join(". ");
    }
  }
  if (error instanceof Error) return error.message;
  return "We could not load your identity verification details.";
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    date,
  );
}

function VerificationDocument({
  title,
  url,
  isPdf,
}: {
  title: string;
  url: string;
  isPdf: boolean;
}) {
  return (
    <article className="space-y-3 rounded-xl border border-border bg-background p-4">
      <h3 className="font-medium text-foreground">{title}</h3>
      <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface">
        {isPdf ? (
          <iframe
            title={title}
            src={url}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-80 w-full"
          />
        ) : (
          <Image
            src={url}
            alt={title}
            width={1200}
            height={900}
            unoptimized
            className="max-h-80 w-full object-contain"
          />
        )}
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-10 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        Open document
      </a>
    </article>
  );
}

export default function SellerIdentityVerificationPage() {
  const [profile, setProfile] =
    useState<SellerVerificationProfileResponse | null>(null);
  const [documents, setDocuments] =
    useState<SellerVerificationDocumentLinks | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    void Promise.all([
      getMySellerVerificationProfile(),
      getMySellerVerificationDocumentLinks(),
    ])
      .then(([loadedProfile, loadedDocuments]) => {
        if (!active) return;
        setProfile(loadedProfile);
        setDocuments(loadedDocuments);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadAttempt]);

  const retryLoading = () => {
    setLoadError(null);
    setLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <LoaderCircle
          className="size-8 animate-spin text-primary"
          aria-label="Loading identity verification"
        />
      </div>
    );
  }

  if (loadError || !profile || !documents) {
    return (
      <section className="mx-auto w-full max-w-3xl space-y-4 px-4 py-10 sm:px-6">
        <ShieldCheck className="size-8 text-tertiary" aria-hidden="true" />
        <h2 className="font-heading text-2xl font-bold text-foreground">
          We couldn&apos;t load identity verification
        </h2>
        <p role="alert" className="text-sm leading-6 text-muted">
          {loadError ?? "Your identity verification details are unavailable."}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={retryLoading}
        >
          Try again
        </Button>
      </section>
    );
  }

  const status = verificationStatus[profile.verification_status];
  const submittedDate = formatDate(profile.submitted_at);
  const verifiedDate = formatDate(profile.verified_at);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div className="flex gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {profile.verification_status === "approved" ? (
              <BadgeCheck className="size-5" aria-hidden="true" />
            ) : (
              <ShieldCheck className="size-5" aria-hidden="true" />
            )}
          </span>
          <div>
            <h1 className="text-xl font-semibold text-foreground">
              Identity verification
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
              Review the identity details and documents submitted for your
              seller account. This page is read-only.
            </p>
          </div>
        </div>
        <span
          className={`inline-flex min-h-9 items-center self-start rounded-full border px-3 text-sm font-medium ${status.className}`}
        >
          {status.label}
        </span>
      </header>

      <section className="space-y-5 rounded-2xl border border-border bg-background p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {profile.verification_status === "pending" ? (
              <Clock3 className="size-5" aria-hidden="true" />
            ) : (
              <FileCheck2 className="size-5" aria-hidden="true" />
            )}
          </span>
          <p className="text-sm leading-6 text-muted">{status.description}</p>
        </div>

        {profile.rejection_reason && (
          <p className="rounded-xl border border-tertiary/20 bg-tertiary/10 p-4 text-sm leading-6 text-tertiary">
            {profile.rejection_reason}
          </p>
        )}

        <dl className="grid gap-4 rounded-xl border border-border bg-surface p-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Seller type</dt>
            <dd className="mt-1 font-medium text-foreground">
              {profile.entity_type === "business"
                ? "Registered business"
                : "Individual"}
            </dd>
          </div>
          {profile.entity_type === "business" && (
            <>
              <div>
                <dt className="text-muted">Business name</dt>
                <dd className="mt-1 font-medium text-foreground">
                  {profile.business_name || "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Registration number</dt>
                <dd className="mt-1 font-medium text-foreground">
                  {profile.business_registration_number || "Not provided"}
                </dd>
              </div>
            </>
          )}
          <div>
            <dt className="text-muted">Identity document type</dt>
            <dd className="mt-1 font-medium text-foreground">
              {profile.identity_type
                ? identityTypeLabels[profile.identity_type]
                : "Not provided"}
            </dd>
          </div>
          {submittedDate && (
            <div>
              <dt className="text-muted">Submitted</dt>
              <dd className="mt-1 font-medium text-foreground">
                {submittedDate}
              </dd>
            </div>
          )}
          {verifiedDate && (
            <div>
              <dt className="text-muted">Reviewed</dt>
              <dd className="mt-1 font-medium text-foreground">
                {verifiedDate}
              </dd>
            </div>
          )}
        </dl>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-background p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Submitted documents
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Private previews are available only to you and expire after a short
            time. Refresh the page to renew them.
          </p>
        </div>
        {documents.identity_document_url || documents.business_document_url ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {documents.identity_document_url && (
              <VerificationDocument
                title="Identity document"
                url={documents.identity_document_url}
                isPdf={documents.identity_document_is_pdf}
              />
            )}
            {profile.entity_type === "business" &&
              documents.business_document_url && (
                <VerificationDocument
                  title="Business registration document"
                  url={documents.business_document_url}
                  isPdf={documents.business_document_is_pdf}
                />
              )}
          </div>
        ) : (
          <p className="rounded-xl border border-border bg-surface p-4 text-sm leading-6 text-muted">
            No verification documents have been submitted yet.
          </p>
        )}
      </section>
    </div>
  );
}
