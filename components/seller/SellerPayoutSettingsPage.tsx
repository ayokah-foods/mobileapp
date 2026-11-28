"use client";

import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { LoaderCircle, Wallet } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/common/Button";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { TextInput } from "@/components/common/TextInput";
import PayoutChangeOtpModal from "@/components/seller/PayoutChangeOtpModal";
import { requestPayoutChangeOtp } from "@/services/auth";
import { getAuthSession } from "@/services/authSession";
import { fetchCountries, type Country } from "@/services/countries";
import {
  fetchNigerianPayoutBanks,
  resolveNigerianPayoutAccount,
  getMySellerPayoutAccounts,
  saveSellerPayoutAccount,
  type SellerPayoutAccount,
  type SellerPayoutPayload,
  type SellerPayoutMethod,
  type NigerianBank,
} from "@/services/sellerOnboarding";

const payoutMethods: Array<{
  value: SellerPayoutMethod;
  label: string;
}> = [
  { value: "bank_account", label: "Bank account" },
  { value: "mobile_money", label: "Mobile money" },
  { value: "paypal", label: "PayPal" },
  { value: "other", label: "Other" },
];

type PayoutForm = {
  bankName: string;
  accountName: string;
  accountNumber: string;
  iban: string;
  routingNumber: string;
  swiftBic: string;
};

type FieldErrors = Record<string, string>;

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
  return "We could not save your payout details. Please try again.";
}

function maskAccountIdentifier(identifier: string): string {
  if (identifier.includes("@")) {
    const [name = "", domain = ""] = identifier.split("@");
    return `${name.slice(0, 1)}***@${domain}`;
  }
  return `•••• ${identifier.slice(-4)}`;
}

function payoutMethodLabel(method: SellerPayoutMethod): string {
  return payoutMethods.find((option) => option.value === method)?.label ?? method;
}

function getSuggestedCountry(
  countries: Country[],
  preferredCode?: string,
): Country | undefined {
  return (
    countries.find((country) => country.code === preferredCode) ??
    countries.find((country) => country.code === "GB") ??
    countries[0]
  );
}

export default function SellerPayoutSettingsPage({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const [accounts, setAccounts] = useState<SellerPayoutAccount[]>([]);
  const [accountEmail, setAccountEmail] = useState("");
  const [countries, setCountries] = useState<Country[]>([]);
  const [countryCode, setCountryCode] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [nigerianBanks, setNigerianBanks] = useState<NigerianBank[]>([]);
  const [resolvedAccountName, setResolvedAccountName] = useState("");
  const [verifyingAccount, setVerifyingAccount] = useState(false);
  const [method, setMethod] = useState<SellerPayoutMethod>("bank_account");
  const [form, setForm] = useState<PayoutForm>({
    bankName: "",
    accountName: "",
    accountNumber: "",
    iban: "",
    routingNumber: "",
    swiftBic: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [requestingOtp, setRequestingOtp] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [pendingPayout, setPendingPayout] =
    useState<SellerPayoutPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const selectedCountry = countries.find(
    (country) => country.code === countryCode,
  );
  const payoutCurrency = selectedCountry?.currency_code ?? "GBP";
  const payoutCurrencyName = payoutCurrency
    ? new Intl.DisplayNames(undefined, { type: "currency" }).of(
        payoutCurrency,
      )
    : null;

  useEffect(() => {
    let active = true;

    void (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const [loadedAccounts, loadedCountries, session] = await Promise.all([
          getMySellerPayoutAccounts(),
          fetchCountries(),
          getAuthSession(),
        ]);
        const activeCountries = loadedCountries.filter(
          (country) => country.is_active,
        );
        if (!activeCountries.length) {
          throw new Error("No supported countries are available.");
        }
        if (!active) return;

        const primaryAccount =
          loadedAccounts.find((account) => account.is_primary) ??
          loadedAccounts[0];
        const suggestedCountry = getSuggestedCountry(
          activeCountries,
          session?.country_code,
        );
        setAccounts(loadedAccounts);
        setAccountEmail(session?.user?.email ?? "");
        setCountries(activeCountries);
        setCountryCode(suggestedCountry?.code ?? "");
        if (primaryAccount) {
          setMethod(
            suggestedCountry?.code === "NG"
              ? "bank_account"
              : primaryAccount.payout_method,
          );
          setForm((current) => ({
            ...current,
            bankName: primaryAccount.bank_name,
            accountName: primaryAccount.account_name,
            iban: primaryAccount.iban ?? "",
            routingNumber: primaryAccount.routing_number ?? "",
            swiftBic: primaryAccount.swift_bic ?? "",
          }));
        }
      } catch (error) {
        if (active) setLoadError(getErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [loadAttempt]);

  useEffect(() => {
    if (countryCode !== "NG") return;
    let active = true;
    fetchNigerianPayoutBanks()
      .then((banks) => {
        if (active) setNigerianBanks(banks);
      })
      .catch((error: unknown) => {
        if (active) setActionError(getErrorMessage(error));
      });
    return () => {
      active = false;
    };
  }, [countryCode]);

  const updateForm = (field: keyof PayoutForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setActionError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const selectedCountry = countries.find(
      (country) => country.code === countryCode,
    );
    const validationErrors: FieldErrors = {};
    if (!selectedCountry) {
      validationErrors.country = "Choose the country where the account is held.";
    }
    if (countryCode !== "NG" && form.bankName.trim().length < 2) {
      validationErrors.bankName = "Enter a bank or payout provider name.";
    }
    if (countryCode === "NG" && !bankCode) {
      validationErrors.bankName = "Choose a Nigerian bank.";
    }
    if (countryCode === "NG" && !resolvedAccountName) {
      validationErrors.accountName =
        "Verify the account to fill its confirmed holder name.";
    }
    if (form.accountName.trim().length < 2) {
      validationErrors.accountName = "Enter the account holder name.";
    }

    const accountIdentifier = form.accountNumber.trim();
    const normalizedIdentifier = accountIdentifier.replace(/[\s-]/g, "");
    const isPayoutEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      accountIdentifier,
    );
    if (
      normalizedIdentifier.length < 4 ||
      normalizedIdentifier.length > 50 ||
      (!/^[a-z0-9]+$/i.test(normalizedIdentifier) && !isPayoutEmail)
    ) {
      validationErrors.accountNumber =
        "Enter 4–50 letters or numbers, or a valid payout email.";
    }
    if (
      countryCode === "NG" &&
      !/^\d{10}$/.test(normalizedIdentifier)
    ) {
      validationErrors.accountNumber =
        "Enter a valid 10-digit Nigerian bank account number.";
    }
    if (form.iban.trim().length > 34) {
      validationErrors.iban = "IBAN must be 34 characters or fewer.";
    }
    if (form.routingNumber.trim().length > 30) {
      validationErrors.routingNumber =
        "Routing number must be 30 characters or fewer.";
    }
    if (form.swiftBic.trim().length > 20) {
      validationErrors.swiftBic = "SWIFT / BIC must be 20 characters or fewer.";
    }

    setErrors(validationErrors);
    if (Object.keys(validationErrors).length || !selectedCountry) return;

    if (!accountEmail) {
      setActionError("Your account email is unavailable. Reload and try again.");
      return;
    }

    const payoutPayload: SellerPayoutPayload = {
      payout_method: countryCode === "NG" ? "bank_account" : method,
      bank_name:
        countryCode === "NG"
          ? nigerianBanks.find((bank) => bank.code === bankCode)?.name ?? ""
          : form.bankName.trim(),
      bank_code: countryCode === "NG" ? bankCode : null,
      account_name:
        countryCode === "NG"
          ? resolvedAccountName
          : form.accountName.trim(),
      account_number: accountIdentifier,
      iban: form.iban.trim() || null,
      routing_number: form.routingNumber.trim() || null,
      swift_bic: form.swiftBic.trim() || null,
      currency: selectedCountry.currency_code,
      country_code: selectedCountry.code,
      is_primary: true,
    };

    setRequestingOtp(true);
    setActionError(null);
    try {
      await requestPayoutChangeOtp();
      setPendingPayout(payoutPayload);
      setShowOtpModal(true);
    } catch (error) {
      const message = getErrorMessage(error);
      setActionError(message);
      toast.error(message);
    } finally {
      setRequestingOtp(false);
    }
  };

  const handlePayoutOtpConfirm = async (verificationToken: string) => {
    if (!pendingPayout) {
      throw new Error("Your payout change has expired. Start again.");
    }

    setSaving(true);
    try {
      const savedAccount = await saveSellerPayoutAccount(
        pendingPayout,
        verificationToken,
      );
      setAccounts((current) => [
        ...current
          .filter((account) => account.id !== savedAccount.id)
          .map((account) => ({ ...account, is_primary: false })),
        savedAccount,
      ]);
      setForm((current) => ({ ...current, accountNumber: "" }));
      setErrors({});
      setPendingPayout(null);
      setShowOtpModal(false);
      toast.success("Your payout account has been saved.");
    } finally {
      setSaving(false);
    }
  };

  const closeOtpModal = () => {
    if (saving || requestingOtp) return;
    setShowOtpModal(false);
    setPendingPayout(null);
  };

  const resolveAccount = async () => {
    if (countryCode !== "NG") return;
    if (!bankCode || !/^\d{10}$/.test(form.accountNumber)) {
      setActionError("Choose a bank and enter a valid 10-digit account number.");
      return;
    }
    setVerifyingAccount(true);
    setResolvedAccountName("");
    try {
      const resolved = await resolveNigerianPayoutAccount(
        form.accountNumber,
        bankCode,
      );
      setResolvedAccountName(resolved.account_name);
      setForm((current) => ({
        ...current,
        accountName: resolved.account_name,
      }));
      setErrors((current) => {
        const next = { ...current };
        delete next.accountName;
        return next;
      });
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setVerifyingAccount(false);
    }
  };

  if (loading) {
    return (
      <div
        className="flex min-h-56 items-center justify-center"
        aria-live="polite"
      >
        <LoaderCircle
          className="size-7 animate-spin text-primary"
          aria-label="Loading payout settings"
        />
      </div>
    );
  }

  if (loadError) {
    return (
      <section className="mx-auto w-full max-w-3xl space-y-4 px-4 py-10 sm:px-6">
        <h2 className="font-heading text-2xl font-bold text-foreground">
          We couldn&apos;t load your payout settings
        </h2>
        <p role="alert" className="text-sm leading-6 text-muted">
          {loadError}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setLoadAttempt((attempt) => attempt + 1)}
        >
          Try again
        </Button>
      </section>
    );
  }

  return (
    <div className={embedded ? "space-y-5" : "mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8"}>
      {!embedded && <header className="flex gap-3 rounded-2xl border border-border bg-background p-5 sm:p-6">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Wallet className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            Payout settings
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Manage the bank or payout provider where you receive seller
            earnings. Saved account identifiers are only shown in masked form.
            Changes require a confirmation code sent to your account email.
          </p>
        </div>
      </header>}

      {actionError && (
        <p
          role="alert"
          className="rounded-xl border border-tertiary/30 bg-tertiary/5 p-4 text-sm text-tertiary"
        >
          {actionError}
        </p>
      )}

      <section className="space-y-4 rounded-3xl border border-border bg-surface p-5 sm:p-6">
        {accounts.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">
              Saved payout accounts
            </h3>
            {accounts.map((account) => {
              const countryName =
                countries.find(
                  (country) => country.code === account.country_code,
                )?.name ??
                account.country_code ??
                "Country not provided";
              return (
                <article
                  key={account.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">
                      {account.bank_name} ·{" "}
                      {payoutMethodLabel(account.payout_method)}
                    </p>
                    <p className="mt-1 wrap-break-word text-sm text-muted">
                      {account.account_name} ·{" "}
                      {maskAccountIdentifier(account.account_number)}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {countryName} · {account.currency}
                      {account.is_verified ? " · Verified" : " · Unverified"}
                    </p>
                  </div>
                  {account.is_primary && (
                    <span className="inline-flex min-h-8 shrink-0 items-center self-start rounded-full border border-primary/20 bg-primary/10 px-3 text-xs font-medium text-primary sm:self-auto">
                      Primary
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="rounded-xl border border-border bg-surface p-4 text-sm leading-6 text-muted">
            {accounts.length
              ? "Enter the full account number to update that account, or a new number to add another account and make it primary."
              : "Your payout details are stored securely and can be updated later."}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectDropdown
              label="Payout method"
              value={method}
              disabled={countryCode === "NG"}
              onChange={(event) => {
                const value = event.target.value;
                if (payoutMethods.some((option) => option.value === value)) {
                  setMethod(value as SellerPayoutMethod);
                }
              }}
              options={
                countryCode === "NG"
                  ? [{ value: "bank_account", label: "Bank account" }]
                  : payoutMethods
              }
            />
            {countryCode === "NG" ? (
              <SelectDropdown
                label="Bank"
                value={bankCode}
                onChange={(event) => {
                  setBankCode(event.target.value);
                  setResolvedAccountName("");
                }}
                options={nigerianBanks.map((bank) => ({
                  value: bank.code,
                  label: bank.name,
                }))}
                placeholder="Choose bank"
                error={errors.bankName}
                required
              />
            ) : (
              <TextInput
                label="Bank or payout provider"
                value={form.bankName}
                onChange={(event) => updateForm("bankName", event.target.value)}
                minLength={2}
                maxLength={100}
                autoComplete="organization"
                error={errors.bankName}
                required
                placeholder="Your bank or wallet provider"
              />
            )}
            <TextInput
              label="Account holder name"
              value={
                countryCode === "NG"
                  ? resolvedAccountName
                  : form.accountName
              }
              readOnly={countryCode === "NG"}
              onChange={(event) => updateForm("accountName", event.target.value)}
              minLength={2}
              maxLength={150}
              autoComplete="name"
              error={errors.accountName}
              required
            />
            <TextInput
              label="Account number or wallet ID"
              type="text"
              value={form.accountNumber}
              onChange={(event) =>
                {
                  updateForm(
                    "accountNumber",
                    countryCode === "NG"
                      ? event.target.value.replace(/\D/g, "").slice(0, 10)
                      : event.target.value,
                  );
                  setResolvedAccountName("");
                }
              }
              minLength={countryCode === "NG" ? 10 : 4}
              maxLength={countryCode === "NG" ? 10 : 50}
              inputMode={countryCode === "NG" ? "numeric" : undefined}
              autoComplete="new-password"
              error={errors.accountNumber}
              helperText="Re-enter the full identifier to save or update the account."
              required
            />
            {countryCode === "NG" && (
              <Button
                type="button"
                variant="outline"
                loading={verifyingAccount}
                disabled={
                  !bankCode ||
                  form.accountNumber.length !== 10 ||
                  Boolean(resolvedAccountName)
                }
                onClick={() => void resolveAccount()}
                className="self-end"
              >
                {resolvedAccountName
                  ? "Account verified"
                  : "Verify bank account"}
              </Button>
            )}
            <div className="rounded-xl border border-border bg-background px-3.5 py-3 sm:col-span-2">
              <p className="text-xs font-medium text-muted">
                Payout country and currency
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {selectedCountry?.flag ? `${selectedCountry.flag} ` : ""}
                {selectedCountry?.name ?? countryCode} · {payoutCurrency}
                {payoutCurrencyName ? ` — ${payoutCurrencyName}` : ""}
              </p>
            </div>
          </div>
          {countryCode !== "NG" && <div className="grid gap-4 sm:grid-cols-3">
            <TextInput
              label="IBAN (optional)"
              value={form.iban}
              onChange={(event) => updateForm("iban", event.target.value)}
              maxLength={34}
              autoComplete="off"
              error={errors.iban}
            />
            <TextInput
              label="Routing / sort code (optional)"
              value={form.routingNumber}
              onChange={(event) =>
                updateForm("routingNumber", event.target.value)
              }
              maxLength={30}
              autoComplete="off"
              error={errors.routingNumber}
            />
            <TextInput
              label="SWIFT / BIC (optional)"
              value={form.swiftBic}
              onChange={(event) => updateForm("swiftBic", event.target.value)}
              maxLength={20}
              autoComplete="off"
              error={errors.swiftBic}
            />
          </div>}
          <Button
            type="submit"
            fullWidth
            loading={saving || requestingOtp}
          >
            Save payout account
          </Button>
        </form>
      </section>
      {showOtpModal && (
        <PayoutChangeOtpModal
          email={accountEmail}
          onClose={closeOtpModal}
          onConfirm={handlePayoutOtpConfirm}
        />
      )}
    </div>
  );
}
