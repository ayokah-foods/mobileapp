"use client";

import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import Link from "next/link";
import {
  BadgeCheck,
  Clock3,
  FileCheck2,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import toast from "react-hot-toast";
import { getAuthSession } from "@/services/authSession";
import { fetchCountries } from "@/services/countries";
import {
  getMySellerVerificationProfile,
  submitSellerVerification,
  uploadSellerDocument,
  type SellerEntityType,
  type SellerIdentityType,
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

const standardIdentityOptions: Array<{
  value: SellerIdentityType;
  label: string;
}> = [
  { value: "national_id", label: "National identity card" },
  { value: "passport", label: "Passport" },
  { value: "drivers_license", label: "Driving licence" },
  { value: "residence_permit", label: "Residence permit" },
  { value: "other", label: "Other government ID" },
];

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

export default function SellerIdentityVerificationPage({
  embedded = false,
  onCompleted,
  onStatusLoaded,
}: {
  embedded?: boolean;
  onCompleted?: () => void;
  onStatusLoaded?: (
    status: SellerVerificationProfileResponse["verification_status"],
  ) => void;
}) {
  const [profile, setProfile] =
    useState<SellerVerificationProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [countryCode, setCountryCode] = useState("");
  const [businessType, setBusinessType] =
    useState<SellerEntityType>("individual");
  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [businessDocument, setBusinessDocument] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    void Promise.all([
      getMySellerVerificationProfile(),
      fetchCountries(),
      getAuthSession(),
    ])
      .then(([loadedProfile, loadedCountries, session]) => {
        if (!active) return;
        setProfile(loadedProfile);
        onStatusLoaded?.(loadedProfile.verification_status);
        const activeCountries = loadedCountries.filter(
          (country) => country.is_active,
        );
        setCountryCode(
          session?.country_code ??
            activeCountries.find((country) => country.code === "GB")?.code ??
            activeCountries[0]?.code ??
            "",
        );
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
  }, [loadAttempt, onStatusLoaded]);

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

  if (loadError || !profile) {
    return (
      <section className="mx-auto w-full max-w-screen-2xl space-y-4">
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
  const isNigeria = countryCode === "NG";
  const editable =
    profile.verification_status === "unsubmitted" ||
    profile.verification_status === "rejected";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const identityNumber = String(formData.get("identity_no") ?? "").trim();
    if (isNigeria && !/^\d{11}$/.test(identityNumber)) {
      toast.error("Enter your 11-digit Bank Verification Number.");
      return;
    }
    if (!isNigeria && !identityDocument) {
      toast.error("Upload your identity document.");
      return;
    }
    if (businessType === "business" && !businessDocument) {
      toast.error("Upload your business registration document.");
      return;
    }

    setSubmitting(true);
    try {
      const identityPath =
        identityDocument && !isNigeria
          ? await uploadSellerDocument(identityDocument)
          : null;
      const businessPath =
        businessDocument && businessType === "business"
          ? await uploadSellerDocument(businessDocument)
          : undefined;
      const updated = await submitSellerVerification(countryCode, {
        entity_type: businessType,
        ...(businessType === "business"
          ? {
              business_name: String(
                formData.get("business_name") ?? "",
              ).trim(),
              business_registration_number: String(
                formData.get("business_registration_number") ?? "",
              ).trim(),
              business_document_path: businessPath,
            }
          : {}),
        identity_type:
          isNigeria
            ? "bvn"
            : (String(formData.get("identity_type")) as SellerIdentityType),
        identity_document_path: identityPath,
        identity_no: identityNumber,
      });
      setProfile(updated);
      toast.success("Your identity details have been submitted.");
      onCompleted?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={embedded ? "space-y-5" : "mx-auto w-full max-w-screen-2xl space-y-6"}>
      {!embedded && <header className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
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
              Submit and review the identity details used to verify your seller
              account.
            </p>
          </div>
        </div>
        <span
          className={`inline-flex min-h-9 items-center self-start rounded-full border px-3 text-sm font-medium ${status.className}`}
        >
          {status.label}
        </span>
      </header>}

      {editable && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-border bg-surface p-5 sm:p-6"
        >
          <h2 className="text-lg font-semibold text-foreground">
            Verify your identity
          </h2>
          <p className="text-sm leading-6 text-muted">
            This step collects your identity number and, depending on your
            country and seller type, an identity document, BVN, or business
            registration document to verify your seller account. See our{" "}
            <Link href="/privacy" className="font-semibold text-primary underline">
              Privacy Policy
            </Link>{" "}
            or{" "}
            <Link
              href="/delete-account"
              className="font-semibold text-primary underline"
            >
              request account deletion
            </Link>
            .
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectDropdown
              label="Seller registration"
              value={businessType}
              onChange={(event) =>
                setBusinessType(event.target.value as SellerEntityType)
              }
              options={[
                { value: "individual", label: "Not yet registered" },
                { value: "business", label: "Registered business" },
              ]}
            />
          </div>
          {businessType === "business" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Registered business name"
                name="business_name"
                required
              />
              <TextInput
                label="Business registration number"
                name="business_registration_number"
                required
              />
              <label className="space-y-1.5 text-sm font-medium text-foreground sm:col-span-2">
                Business registration document
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(event) =>
                    setBusinessDocument(event.target.files?.[0] ?? null)
                  }
                  className="block min-h-12 w-full rounded-xl border border-border bg-background p-2"
                  required
                />
              </label>
            </div>
          )}
          {!isNigeria && (
            <SelectDropdown
              label="Identity type"
              name="identity_type"
              options={standardIdentityOptions}
            />
          )}
          {isNigeria && <input type="hidden" name="identity_type" value="bvn" />}
          <TextInput
            label={
              isNigeria
                ? "Bank Verification Number (BVN)"
                : "Identity document number"
            }
            name="identity_no"
            type={isNigeria ? "tel" : "text"}
            inputMode={isNigeria ? "numeric" : undefined}
            minLength={isNigeria ? 11 : 4}
            maxLength={isNigeria ? 11 : 50}
            pattern={isNigeria ? "[0-9]{11}" : undefined}
            required
          />
          {!isNigeria && (
            <label className="space-y-1.5 text-sm font-medium text-foreground">
              Identity document
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(event) =>
                  setIdentityDocument(event.target.files?.[0] ?? null)
                }
                className="block min-h-12 w-full rounded-xl border border-border bg-background p-2"
                required
              />
            </label>
          )}
          <Button type="submit" fullWidth loading={submitting}>
            Submit verification
          </Button>
        </form>
      )}

      {!editable && <section className="space-y-5 rounded-3xl border border-border bg-surface p-5 sm:p-6">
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
      </section>}
    </div>
  );
}
