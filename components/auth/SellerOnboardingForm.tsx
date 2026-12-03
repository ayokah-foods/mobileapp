"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios, { AxiosError } from "axios";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  LoaderCircle,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Store,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import RichTextEditor from "@/components/common/RichTextEditor";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import { useSignOut } from "@/hooks/useSignOut";
import { getAuthSession } from "@/services/authSession";
import { fetchRootCategories, type RootCategory } from "@/services/categories";
import {
  getMySellerShop,
  hasRequiredSellerShopDetails,
  hasSellerShopDescription,
  saveSellerShop,
  type SellerShopResponse,
  type SellerShopType,
} from "@/services/sellerOnboarding";

type OnboardingStep = "storefront" | "complete";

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
];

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

export function SellerOnboardingForm() {
  const router = useRouter();
  const { signOut, signingOut } = useSignOut();
  const [step, setStep] = useState<OnboardingStep>("storefront");
  const [shop, setShop] = useState<SellerShopResponse | null>(null);
  const [shopType, setShopType] = useState<SellerShopType>("product");
  const [categories, setCategories] = useState<RootCategory[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [requiresSignIn, setRequiresSignIn] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [categoryAttempt, setCategoryAttempt] = useState(0);

  const signOutButton = (
    <Button
      type="button"
      variant="outline"
      className="min-h-10 shrink-0 px-3 text-sm"
      onClick={() => void signOut()}
      disabled={signingOut}
      aria-busy={signingOut}
    >
      {signingOut ? (
        <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
      ) : (
        <LogOut size={16} aria-hidden="true" />
      )}
      {signingOut ? "Signing out…" : "Sign out"}
    </Button>
  );

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const [, shopResult] = await Promise.allSettled([
          getAuthSession(),
          getMySellerShop(),
        ]);
        if (
          shopResult.status === "rejected" &&
          !(
            axios.isAxiosError(shopResult.reason) &&
            shopResult.reason.response?.status === 404
          )
        ) {
          throw shopResult.reason;
        }
        const loadedShop =
          shopResult.status === "fulfilled" ? shopResult.value : null;

        if (!active) return;

        setShop(loadedShop);
        setShopType(loadedShop?.shop_type ?? "product");
        setCategoryId(
          loadedShop?.primary_category_id
            ? String(loadedShop.primary_category_id)
            : "",
        );
        setDescription(loadedShop?.description ?? "");
        setStep(
          hasRequiredSellerShopDetails(loadedShop) ? "complete" : "storefront",
        );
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
      router.replace("/seller/items/new");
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
    const shopName = String(data.get("shop_name") ?? "").trim();
    const shopDescription = description.trim();
    const selectedCategory = Number(categoryId);
    if (shopName.length < 2 || shopName.length > 150) {
      toast.error("Enter a shop name between 2 and 150 characters.");
      return;
    }
    if (
      !categoryId ||
      !Number.isInteger(selectedCategory) ||
      selectedCategory <= 0
    ) {
      toast.error("Choose the main category that best fits your shop.");
      return;
    }
    if (!hasSellerShopDescription(shopDescription)) {
      toast.error("Add a description for your shop before continuing.");
      return;
    }

    setSubmitting(true);
    try {
      const savedShop = await saveSellerShop({
        name: shopName,
        headline: String(data.get("headline") ?? "").trim() || null,
        description: shopDescription,
        address_line: shop?.address_line ?? null,
        city: shop?.city ?? null,
        state: shop?.state ?? null,
        country: shop?.country ?? null,
        country_code: shop?.country_code ?? null,
        postal_code: shop?.postal_code ?? null,
        place_id: shop?.place_id ?? null,
        primary_category_id: selectedCategory,
        logo: null,
        banner: null,
        vacation_mode: shop?.vacation_mode ?? false,
        vacation_message: shop?.vacation_message ?? null,
        shop_type: shop?.shop_type ?? shopType,
        support_email: shop?.support_email ?? null,
        support_phone: shop?.support_phone ?? null,
        social_links: shop?.social_links ?? null,
      });
      setShop(savedShop);
      setDescription(savedShop.description ?? "");
      if (!hasRequiredSellerShopDetails(savedShop)) {
        setStep("storefront");
        toast.error("Complete your shop name, category, and description.");
        return;
      }
      setStep("complete");
      toast.success(
        shop ? "Shop details saved." : "Shop created. Add your first item next.",
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <section className="space-y-4" aria-live="polite">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted">Loading your seller setup...</p>
          {signOutButton}
        </div>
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
          {signOutButton}
        </div>
      </section>
    );
  }

  const currentStepIndex = steps.findIndex((item) => item.id === step);

  return (
    <div className="space-y-7">
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
            <Building2 size={14} aria-hidden="true" />
            Seller onboarding
          </p>
          {signOutButton}
        </div>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Let&apos;s get you ready to sell.
        </h1>
        <p className="text-sm leading-6 text-muted">
          Add the basics for your shop now. You can complete identity and
          payout setup later.
        </p>
      </header>

      {step !== "complete" && (
        <ol
          aria-label="Seller setup progress"
          className="grid grid-cols-1 gap-2"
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
                Add your shop name, category, and description before
                continuing.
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
                disabled={Boolean(shop)}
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
            <RichTextEditor
              label="Shop description"
              value={description}
              onChange={setDescription}
              helperText="Required before you can access the seller portal."
              placeholder="Tell customers what makes your products or services special"
            />
          </section>
          <Button type="submit" fullWidth loading={submitting}>
            {shop
              ? "Save shop details and continue"
              : "Create shop and add first item"}
            <ArrowRight size={17} aria-hidden="true" />
          </Button>
        </form>
      )}

      {step === "complete" && (
        <section
          aria-labelledby="seller-onboarding-complete"
          className="rounded-3xl border border-border bg-surface p-6 text-center sm:p-8"
        >
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <BadgeCheck size={28} aria-hidden="true" />
          </span>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
            Shop setup complete
          </p>
          <h2
            id="seller-onboarding-complete"
            className="mt-2 font-heading text-2xl font-bold text-foreground sm:text-3xl"
          >
            Your shop is ready for its first item
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            Start listing now. Complete identity and payout setup later before
            you receive seller earnings.
          </p>
          <Link
            href="/seller/items/new"
            className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Add your first item
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </section>
      )}
    </div>
  );
}
