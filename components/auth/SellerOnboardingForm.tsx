"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios, { AxiosError } from "axios";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  FileCheck2,
  RefreshCw,
  ShieldCheck,
  Store,
  Wallet,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextArea } from "@/components/common/TextArea";
import { TextInput } from "@/components/common/TextInput";
import PayoutChangeOtpModal from "@/components/seller/PayoutChangeOtpModal";
import { requestPayoutChangeOtp } from "@/services/auth";
import { getAuthSession } from "@/services/authSession";
import { fetchRootCategories, type RootCategory } from "@/services/categories";
import { fetchCountries, type Country } from "@/services/countries";
import {
  getMySellerProfile,
  getMySellerShop,
  saveSellerPayoutAccount,
  saveSellerShop,
  submitSellerVerification,
  uploadSellerDocument,
  type SellerPayoutPayload,
  type SellerEntityType,
  type SellerIdentityType,
  type SellerProfileResponse,
  type SellerShopResponse,
  type SellerShopType,
} from "@/services/sellerOnboarding";

type OnboardingStep = "storefront" | "identity" | "payout" | "complete";

const steps: Array<{
  id: Exclude<OnboardingStep, "complete">;
  title: string;
  description: string;
  icon: typeof Store;
}> = [
  {
    id: "storefront",
    title: "Your shop",
    description: "Tell customers what you sell",
    icon: Store,
  },
  {
    id: "identity",
    title: "Your identity",
    description: "Submit documents for manual review",
    icon: ShieldCheck,
  },
  {
    id: "payout",
    title: "Your payouts",
    description: "Choose where earnings go",
    icon: Wallet,
  },
];

const identityTypes: Array<{ value: SellerIdentityType; label: string }> = [
  { value: "national_id", label: "National identity card" },
  { value: "passport", label: "Passport" },
  { value: "drivers_license", label: "Driving licence" },
  { value: "residence_permit", label: "Residence permit" },
  { value: "other", label: "Other government ID" },
];

const nigeriaIdentityTypes: Array<{
  value: SellerIdentityType;
  label: string;
}> = [{ value: "bvn", label: "Bank Verification Number (BVN)" }];

const payoutMethods = [
  { value: "bank_account", label: "Bank account" },
  { value: "mobile_money", label: "Mobile money" },
  { value: "paypal", label: "PayPal" },
  { value: "other", label: "Other payout provider" },
] as const;

const countryOptions = (countries: Country[]) =>
  countries.map((country) => ({
    value: country.code,
    label: `${country.flag ? `${country.flag} ` : ""}${country.name}`,
  }));

function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item: { msg?: string }) => item.msg)
        .filter((message): message is string => Boolean(message));
      if (messages.length) return messages.join(". ");
    }
  }
  if (error instanceof Error) return error.message;
  return "We could not complete that request. Please try again.";
}

function getSuggestedCountry(countries: Country[], preferredCode?: string) {
  const localeRegion =
    typeof navigator === "undefined"
      ? ""
      : navigator.language.split("-").pop()?.toUpperCase() ?? "";
  return (
    countries.find((country) => country.code === preferredCode) ??
    countries.find((country) => country.code === localeRegion) ??
    countries.find((country) => country.code === "GB") ??
    countries[0]
  );
}

export function SellerOnboardingForm() {
  const router = useRouter();
  const [step, setStep] = useState<OnboardingStep>("storefront");
  const [shop, setShop] = useState<SellerShopResponse | null>(null);
  const [profile, setProfile] = useState<SellerProfileResponse | null>(null);
  const [countries, setCountries] = useState<Country[]>([]);
  const [identityCountryCode, setIdentityCountryCode] = useState("");
  const [payoutCountryCode, setPayoutCountryCode] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [pendingPayout, setPendingPayout] =
    useState<SellerPayoutPayload | null>(null);
  const isNigeriaIdentity = identityCountryCode === "NG";
  const availableIdentityTypes = isNigeriaIdentity
    ? nigeriaIdentityTypes
    : identityTypes;
  const [showPayoutOtpModal, setShowPayoutOtpModal] = useState(false);
  const [shopType, setShopType] = useState<SellerShopType>("product");
  const [categories, setCategories] = useState<RootCategory[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [businessType, setBusinessType] =
    useState<SellerEntityType>("individual");
  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [businessDocument, setBusinessDocument] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [requiresSignIn, setRequiresSignIn] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [categoryAttempt, setCategoryAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const [loadedProfile, loadedCountries, session] = await Promise.all([
          getMySellerProfile(),
          fetchCountries(),
          getAuthSession(),
        ]);
        let loadedShop: SellerShopResponse | null = null;
        try {
          loadedShop = await getMySellerShop();
        } catch (error) {
          if (!(axios.isAxiosError(error) && error.response?.status === 404)) {
            throw error;
          }
        }

        if (!active) return;

        const activeCountries = loadedCountries.filter(
          (country) => country.is_active,
        );
        const suggestedCountry = getSuggestedCountry(
          activeCountries,
          session?.country_code,
        );
        setProfile(loadedProfile);
        setCountries(activeCountries);
        setShop(loadedShop);
        setAccountEmail(session?.user?.email ?? "");
        if (suggestedCountry) {
          setIdentityCountryCode(suggestedCountry.code);
          setPayoutCountryCode(suggestedCountry.code);
        }
        if (loadedShop) {
          setShopType(loadedShop.shop_type);
          setCategoryId(
            loadedShop.primary_category_id
              ? String(loadedShop.primary_category_id)
              : "",
          );
        }

        const verificationSubmitted = ["pending", "approved"].includes(
          loadedProfile.verification_status,
        );
        if (!loadedShop) {
          setStep("storefront");
        } else if (
          verificationSubmitted &&
          loadedProfile.payout_accounts.length
        ) {
          setStep("complete");
        } else if (verificationSubmitted) {
          setStep("payout");
        } else if (loadedShop) {
          setStep("identity");
        } else {
          setStep("storefront");
        }
      } catch (error) {
        if (active) {
          setLoadError(getErrorMessage(error));
          setRequiresSignIn(
            axios.isAxiosError(error) && error.response?.status === 401,
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [loadAttempt]);

  useEffect(() => {
    if (!loading && step === "complete") {
      router.replace("/seller");
    }
  }, [loading, router, step]);

  useEffect(() => {
    if (step !== "storefront") return;
    const controller = new AbortController();
    fetchRootCategories(controller.signal)
      .then((result) => {
        setCategoryError(null);
        setCategories(result.filter((category) => category.type === shopType));
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setCategoryError(getErrorMessage(error));
        }
      });
    return () => controller.abort();
  }, [categoryAttempt, shopType, step]);

  const handleShopSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const selectedCategory = Number(categoryId);
    if (!categoryId || !Number.isInteger(selectedCategory)) {
      toast.error("Choose the main category that best fits your shop.");
      return;
    }

    setSubmitting(true);
    try {
      const savedShop = await saveSellerShop({
        name: String(data.get("shop_name") ?? "").trim(),
        headline: String(data.get("headline") ?? "").trim() || null,
        description: String(data.get("description") ?? "").trim() || null,
        address_line: null,
        city: null,
        state: null,
        country: null,
        country_code: null,
        postal_code: null,
        place_id: null,
        primary_category_id: selectedCategory,
        logo: null,
        banner: null,
        vacation_mode: false,
        vacation_message: null,
        shop_type: shopType,
        support_email: null,
        support_phone: null,
        social_links: null,
      });
      setShop(savedShop);
      const verificationSubmitted = ["pending", "approved"].includes(
        profile?.verification_status ?? "",
      );
      setStep(
        verificationSubmitted
          ? profile?.payout_accounts.length
            ? "complete"
            : "payout"
          : "identity",
      );
      toast.success("Shop details saved.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleIdentitySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const selectedCountry = countries.find(
      (country) => country.code === identityCountryCode,
    );
    if (!selectedCountry) {
      toast.error("Choose the country that issued your identity document.");
      return;
    }
    if (!isNigeriaIdentity && !identityDocument) {
      toast.error("Upload your identity document to continue.");
      return;
    }
    if (businessType === "business" && !businessDocument) {
      toast.error("Upload your business registration document to continue.");
      return;
    }
    const identityType = availableIdentityTypes.find(
      ({ value }) => value === data.get("identity_type"),
    )?.value;
    if (!identityType) {
      toast.error("Choose a valid identity document type.");
      return;
    }

    const identityNumber = String(data.get("identity_no") ?? "").trim();
    if (
      isNigeriaIdentity &&
      (!/^\d{11}$/.test(identityNumber) || identityType !== "bvn")
    ) {
      toast.error("Enter your 11-digit Bank Verification Number.");
      return;
    }

    setSubmitting(true);
    try {
      const identityDocumentPath =
        identityDocument && !isNigeriaIdentity
          ? await uploadSellerDocument(identityDocument)
          : null;
      const businessDocumentPath =
        businessType === "business" && businessDocument
          ? await uploadSellerDocument(businessDocument)
          : undefined;
      const businessRegistrationNumber = String(
        data.get("business_registration_number") ?? "",
      ).trim();
      const updatedProfile = await submitSellerVerification(
        selectedCountry.code,
        {
          entity_type: businessType,
          ...(businessType === "business"
            ? {
                business_name: String(data.get("business_name") ?? "").trim(),
                business_registration_number: businessRegistrationNumber,
                business_document_path: businessDocumentPath,
              }
            : {}),
          identity_type: identityType,
          identity_document_path: identityDocumentPath,
          identity_no: identityNumber,
        },
      );
      setProfile(updatedProfile);
      setIdentityDocument(null);
      setBusinessDocument(null);
      setStep(
        updatedProfile.payout_accounts.length ? "complete" : "payout",
      );
      toast.success("Your documents are submitted for manual review.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayoutSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const selectedCountry = countries.find(
      (country) => country.code === payoutCountryCode,
    );
    if (!selectedCountry) {
      toast.error("Choose the country where your payout account is held.");
      return;
    }
    const payoutMethod = payoutMethods.find(
      ({ value }) => value === data.get("payout_method"),
    )?.value;
    if (!payoutMethod) {
      toast.error("Choose a valid payout method.");
      return;
    }
    if (!accountEmail) {
      toast.error("Your account email is unavailable. Reload and try again.");
      return;
    }

    const payoutPayload: SellerPayoutPayload = {
      payout_method: payoutMethod,
      bank_name: String(data.get("bank_name") ?? "").trim(),
      account_name: String(data.get("account_name") ?? "").trim(),
      account_number: String(data.get("account_number") ?? "").trim(),
      iban: String(data.get("iban") ?? "").trim() || null,
      routing_number: String(data.get("routing_number") ?? "").trim() || null,
      swift_bic: String(data.get("swift_bic") ?? "").trim() || null,
      currency: "GBP",
      country_code: selectedCountry.code,
      is_primary: true,
    };

    setSubmitting(true);
    try {
      await requestPayoutChangeOtp();
      setPendingPayout(payoutPayload);
      setShowPayoutOtpModal(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayoutOtpConfirm = async (verificationToken: string) => {
    if (!pendingPayout) {
      throw new Error("Your payout change has expired. Start again.");
    }

    setSubmitting(true);
    try {
      await saveSellerPayoutAccount(pendingPayout, verificationToken);
      setPendingPayout(null);
      setShowPayoutOtpModal(false);
      setStep("complete");
      toast.success("Your payout details have been saved.");
    } finally {
      setSubmitting(false);
    }
  };

  const closePayoutOtpModal = () => {
    if (submitting) return;
    setShowPayoutOtpModal(false);
    setPendingPayout(null);
  };

  if (loading) {
    return (
      <section className="space-y-4" aria-live="polite">
        <p className="text-sm text-muted">Loading your seller setup...</p>
        <div className="h-2 w-full animate-pulse rounded-full bg-surface" />
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="space-y-4" aria-labelledby="seller-setup-error">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-tertiary/10 text-tertiary">
          <ShieldCheck size={23} aria-hidden="true" />
        </span>
        <h1
          id="seller-setup-error"
          className="font-heading text-2xl font-bold text-foreground"
        >
          We couldn&apos;t load your seller setup
        </h1>
        <p role="alert" className="text-sm leading-6 text-muted">
          {loadError}
        </p>
        <p className="text-sm leading-6 text-muted">
          {requiresSignIn
            ? "Your sign-in has expired. Sign in again to continue."
            : "Please try again. If this keeps happening, the seller setup service may be temporarily unavailable."}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              setRequiresSignIn(false);
              setLoadAttempt((attempt) => attempt + 1);
            }}
          >
            <RefreshCw size={16} aria-hidden="true" />
            Try again
          </Button>
          {requiresSignIn && (
            <Link
              href="/login"
              className="inline-flex min-h-12 items-center rounded-xl px-4 text-sm font-semibold text-primary hover:bg-surface"
            >
              Sign in again
            </Link>
          )}
          <Link
            href="/register?role=seller"
            className="inline-flex min-h-12 items-center rounded-xl px-4 text-sm font-semibold text-muted hover:bg-surface hover:text-foreground"
          >
            Register as a seller
          </Link>
        </div>
      </section>
    );
  }

  const currentStepIndex = steps.findIndex((item) => item.id === step);

  return (
    <div className="space-y-7">
      <header className="space-y-3">
        <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
          <Building2 size={14} aria-hidden="true" />
          Seller onboarding
        </p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Let&apos;s get you ready to sell.
        </h1>
        <p className="text-sm leading-6 text-muted">
          Complete your shop, identity, and payout details. Your progress is
          saved as you go.
        </p>
      </header>

      {step !== "complete" && (
        <ol
          aria-label="Seller setup progress"
          className="grid grid-cols-3 gap-2"
        >
          {steps.map((item, index) => {
            const Icon = item.icon;
            const complete = index < currentStepIndex;
            const active = index === currentStepIndex;
            return (
              <li
                key={item.id}
                aria-current={active ? "step" : undefined}
                className={[
                  "rounded-2xl border p-3",
                  active
                    ? "border-primary bg-primary/10"
                    : complete
                      ? "border-border bg-surface"
                      : "border-border bg-background",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex h-8 w-8 items-center justify-center rounded-xl",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-surface text-muted",
                  ].join(" ")}
                >
                  {complete ? (
                    <BadgeCheck size={17} aria-hidden="true" />
                  ) : (
                    <Icon size={17} aria-hidden="true" />
                  )}
                </span>
                <span className="mt-2 block text-xs font-semibold text-foreground">
                  {item.title}
                </span>
                <span className="mt-0.5 hidden text-[11px] leading-4 text-muted sm:block">
                  {item.description}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {step === "storefront" && (
        <form onSubmit={handleShopSubmit} className="space-y-5">
          <section className="space-y-4 rounded-3xl border border-border bg-surface p-5 sm:p-6">
            <div>
              <h2 className="font-heading text-xl font-bold text-foreground">
                Set up your storefront
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Start with the name and category customers will see.
              </p>
            </div>
            <TextInput
              label="Shop name"
              name="shop_name"
              defaultValue={shop?.name ?? ""}
              minLength={2}
              maxLength={150}
              autoComplete="organization"
              required
              placeholder="The name customers know you by"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectDropdown
                label="What do you sell?"
                value={shopType}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value === "product" || value === "service") {
                    setShopType(value);
                  }
                }}
                options={[
                  { value: "product", label: "Products" },
                  { value: "service", label: "Services" },
                ]}
              />
              <SelectDropdown
                label="Main category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                options={categories.map((category) => ({
                  value: String(category.id),
                  label: category.name,
                }))}
                placeholder="Choose a category"
                required
                disabled={!categories.length}
              />
            </div>
            {categoryError && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-tertiary">
                <span role="alert">{categoryError}</span>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-9 px-3 text-xs"
                  onClick={() =>
                    setCategoryAttempt((attempt) => attempt + 1)
                  }
                >
                  Retry categories
                </Button>
              </div>
            )}
            <TextInput
              label="Short headline (optional)"
              name="headline"
              defaultValue={shop?.headline ?? ""}
              maxLength={255}
              placeholder="A short introduction to your shop"
            />
            <TextArea
              label="Shop description (optional)"
              name="description"
              defaultValue={shop?.description ?? ""}
              rows={4}
              placeholder="Tell customers what makes your products or services special"
            />
          </section>
          <Button type="submit" fullWidth loading={submitting}>
            Save and continue
            <ArrowRight size={17} aria-hidden="true" />
          </Button>
        </form>
      )}

      {step === "identity" && (
        <form onSubmit={handleIdentitySubmit} className="space-y-5">
          <section className="space-y-4 rounded-3xl border border-border bg-surface p-5 sm:p-6">
            <div>
              <h2 className="font-heading text-xl font-bold text-foreground">
                Verify your identity
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Documents are uploaded as private assets and are used for seller
                verification.
              </p>
            </div>
            {profile?.verification_status === "rejected" && (
              <p className="rounded-2xl border border-tertiary/20 bg-tertiary/10 p-4 text-sm leading-6 text-tertiary">
                {profile.rejection_reason ||
                  "Your previous submission needs an update. Please review and submit again."}
              </p>
            )}
            <SelectDropdown
              label="Country that issued your identity document"
              value={identityCountryCode}
              onChange={(event) => setIdentityCountryCode(event.target.value)}
              options={countryOptions(countries)}
              placeholder="Choose country"
              required
            />
            <SelectDropdown
              label="Seller Registration"
              value={businessType}
              onChange={(event) => {
                const value = event.target.value;
                if (value === "individual" || value === "business") {
                  setBusinessType(value);
                }
              }}
              options={[
                { value: "individual", label: "Not Yet Registered" },
                { value: "business", label: "Registered Business" },
              ]}
              helperText="Select whether you are a registered business or not"
            />
            {businessType === "business" && (
              <>
                <TextInput
                  label="Registered business name"
                  name="business_name"
                  maxLength={150}
                  required
                />
                <TextInput
                  label="Business registration number"
                  name="business_registration_number"
                  maxLength={100}
                  required
                />
                <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                  Business registration document
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={(event) =>
                      setBusinessDocument(event.target.files?.[0] ?? null)
                    }
                    className="min-h-12 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-surface file:px-3 file:py-2 file:text-sm file:font-semibold file:text-foreground"
                    required
                  />
                  <span className="text-xs font-normal text-muted">
                    PDF, JPG, PNG, or WebP; up to 10 MB.
                  </span>
                </label>
              </>
            )}
            <SelectDropdown
              label="Identity document type"
              name="identity_type"
              key={identityCountryCode}
              value={
                isNigeriaIdentity
                  ? "bvn"
                  : undefined
              }
              options={availableIdentityTypes}
            />
            <TextInput
              label={
                isNigeriaIdentity
                  ? "Bank Verification Number (BVN)"
                  : "Identity document number"
              }
              name="identity_no"
              type={isNigeriaIdentity ? "tel" : "text"}
              inputMode={isNigeriaIdentity ? "numeric" : undefined}
              autoComplete="off"
              minLength={isNigeriaIdentity ? 11 : 4}
              maxLength={isNigeriaIdentity ? 11 : 50}
              pattern={isNigeriaIdentity ? "[0-9]{11}" : undefined}
              required
              helperText={
                isNigeriaIdentity
                  ? "Enter your 11-digit BVN. It is hashed and never stored in plain text."
                  : undefined
              }
            />
            {!isNigeriaIdentity && (
              <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                Identity document
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(event) =>
                    setIdentityDocument(event.target.files?.[0] ?? null)
                  }
                  className="min-h-12 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-surface file:px-3 file:py-2 file:text-sm file:font-semibold file:text-foreground"
                  required
                />
                <span className="text-xs font-normal text-muted">
                  PDF, JPG, PNG, or WebP; up to 10 MB.
                </span>
              </label>
            )}
            <p className="text-xs leading-5 text-muted">
              Your identity number is sent to our verification provider and
              stored as a hash; it is not included in activity logs.
            </p>
          </section>
          <Button type="submit" fullWidth loading={submitting}>
            Submit identity documents
            <ArrowRight size={17} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            fullWidth
            onClick={() => setStep("storefront")}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to shop details
          </Button>
        </form>
      )}

      {step === "payout" && (
        <form onSubmit={handlePayoutSubmit} className="space-y-5">
          <section className="space-y-4 rounded-3xl border border-border bg-surface p-5 sm:p-6">
            <div>
              <h2 className="font-heading text-xl font-bold text-foreground">
                Set up your payouts
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Add the account where you want to receive your seller earnings.
                We’ll confirm it with a code sent to your account email.
              </p>
            </div>
            {profile?.verification_status === "pending" && (
              <p className="rounded-2xl border border-primary/20 bg-primary/10 p-4 text-sm leading-6 text-foreground">
                Your identity documents are with our review team. You can finish
                payout setup while the review is in progress.
              </p>
            )}
            <SelectDropdown
              label="Payout method"
              name="payout_method"
              options={payoutMethods.map(({ value, label }) => ({
                value,
                label,
              }))}
            />
            <TextInput
              label="Bank or payout provider"
              name="bank_name"
              minLength={2}
              maxLength={100}
              required
              placeholder="e.g. your bank or wallet provider"
            />
            <TextInput
              label="Account holder name"
              name="account_name"
              minLength={2}
              maxLength={150}
              autoComplete="name"
              required
            />
            <TextInput
              label="Account number or wallet ID"
              name="account_number"
              minLength={4}
              maxLength={50}
              autoComplete="off"
              required
              helperText="This is sent only to the authenticated payouts endpoint. We will not include it in confirmation emails."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectDropdown
                label="Account country"
                value={payoutCountryCode}
                onChange={(event) => setPayoutCountryCode(event.target.value)}
                options={countryOptions(countries)}
                placeholder="Choose country"
                required
              />
              <TextInput
                label="Payout currency"
                value="GBP"
                readOnly
                aria-readonly="true"
                helperText="Set by the selected account country."
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <TextInput
                label="IBAN (optional)"
                name="iban"
                maxLength={34}
                autoComplete="off"
              />
              <TextInput
                label="Routing / sort code (optional)"
                name="routing_number"
                maxLength={30}
                autoComplete="off"
              />
              <TextInput
                label="SWIFT / BIC (optional)"
                name="swift_bic"
                maxLength={20}
                autoComplete="off"
              />
            </div>
          </section>
          <Button type="submit" fullWidth loading={submitting}>
            Save payout details
            <ArrowRight size={17} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            fullWidth
            onClick={() => setStep("identity")}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to identity details
          </Button>
        </form>
      )}

      {step === "complete" && (
        <section
          aria-labelledby="seller-onboarding-complete"
          className="rounded-3xl border border-border bg-surface p-6 text-center sm:p-8"
        >
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <FileCheck2 size={28} aria-hidden="true" />
          </span>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
            Seller setup complete
          </p>
          <h2
            id="seller-onboarding-complete"
            className="mt-2 font-heading text-2xl font-bold text-foreground sm:text-3xl"
          >
            {profile?.verification_status === "approved"
              ? "You’re ready to build your shop"
              : "Your verification is in review"}
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            {profile?.verification_status === "approved"
              ? "Your storefront and payout details are saved. You can continue to the marketplace and start preparing your listings."
              : "Your storefront and payout details are saved. We’ll let you know when your identity review is complete."}
          </p>
          <Link
            href="/seller"
            className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Continue to dashboard
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </section>
      )}
      {showPayoutOtpModal && (
        <PayoutChangeOtpModal
          email={accountEmail}
          onClose={closePayoutOtpModal}
          onConfirm={handlePayoutOtpConfirm}
        />
      )}
    </div>
  );
}
